import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.database import get_db
from app.models.entities import (
    Payment,
    RepairRequest,
    RepairStatusHistory,
    TechnicianProfile,
    User,
)
from app.schemas.schemas import (
    PaymentCreateOrderRequest,
    PaymentOrderResponse,
    PaymentOut,
    PaymentVerifyRequest,
)
from app.services.notification_service import create_notification
from app.services.payment_service import (
    create_payment_order,
    generate_demo_payment_proof,
    verify_payment_signature,
)
from app.services.serializers import serialize_payment

router = APIRouter(prefix="/api/payments", tags=["Payments"])

GST_RATE = 0.18


def _generate_invoice_number() -> str:
    year = datetime.now(timezone.utc).year
    return f"INV-FXL-{year}-{uuid.uuid4().hex[:6].upper()}"


def _load_payment_query(db: Session):
    return db.query(Payment).options(
        joinedload(Payment.repair_request),
        joinedload(Payment.customer),
        joinedload(Payment.technician).joinedload(TechnicianProfile.user),
    )


@router.post("/create-order", response_model=PaymentOrderResponse)
def create_order(
    payload: PaymentCreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repair = db.query(RepairRequest).filter(RepairRequest.id == payload.repair_request_id).first()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")
    if current_user.role == "customer" and repair.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to pay for this repair.")

    existing_paid = (
        db.query(Payment)
        .filter(Payment.repair_request_id == repair.id, Payment.status == "paid")
        .first()
    )
    if existing_paid:
        raise HTTPException(status_code=409, detail="Payment has already been completed for this repair.")

    # Always compute amounts server-side from database records
    repair_amount = float(
        repair.final_cost
        if repair.final_cost is not None
        else (repair.estimated_cost_min if repair.estimated_cost_min is not None else 1200.0)
    )
    service_charge = float(repair.service_charge or 249.0)
    subtotal = repair_amount + service_charge
    tax_amount = round(subtotal * GST_RATE, 2)
    total_amount = round(subtotal + tax_amount, 2)

    invoice_number = _generate_invoice_number()
    order_data = create_payment_order(amount_inr=total_amount, receipt=invoice_number)

    payment = Payment(
        invoice_number=invoice_number,
        repair_request_id=repair.id,
        customer_id=repair.customer_id,
        technician_id=repair.assigned_technician_id,
        repair_amount=repair_amount,
        service_charge=service_charge,
        tax_amount=tax_amount,
        total_amount=total_amount,
        currency=order_data["currency"],
        razorpay_order_id=order_data["order_id"],
        payment_mode=order_data["mode"],
        status="created",
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    demo_pid = None
    demo_sig = None
    if order_data["mode"] == "demo_razorpay":
        demo_pid, demo_sig = generate_demo_payment_proof(order_data["order_id"])

    return PaymentOrderResponse(
        payment_record_id=payment.id,
        invoice_number=payment.invoice_number,
        repair_request_id=repair.id,
        repair_code=repair.repair_code,
        order_id=order_data["order_id"],
        amount_paise=order_data["amount_paise"],
        currency=order_data["currency"],
        key_id=order_data["key_id"],
        mode=order_data["mode"],
        repair_amount=repair_amount,
        service_charge=service_charge,
        tax_amount=tax_amount,
        total_amount=total_amount,
        demo_payment_id=demo_pid,
        demo_signature=demo_sig,
    )


@router.post("/verify", response_model=PaymentOut)
def verify_payment(
    payload: PaymentVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payment = _load_payment_query(db).filter(Payment.id == payload.payment_record_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found.")
    if current_user.role == "customer" and payment.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized payment verification.")

    if payload.simulate_failure:
        payment.status = "failed"
        payment.failure_reason = payload.failure_reason or "Payment cancelled or declined by user."
        db.commit()
        loaded = _load_payment_query(db).filter(Payment.id == payment.id).first()
        return serialize_payment(loaded)

    if payment.razorpay_order_id != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Order ID mismatch.")

    valid = verify_payment_signature(
        order_id=payload.razorpay_order_id,
        payment_id=payload.razorpay_payment_id,
        signature=payload.razorpay_signature,
        mode=payment.payment_mode,
    )
    if not valid:
        payment.status = "failed"
        payment.failure_reason = "Invalid payment signature verification."
        db.commit()
        raise HTTPException(status_code=400, detail="Payment signature verification failed.")

    payment.razorpay_payment_id = payload.razorpay_payment_id
    payment.razorpay_signature = payload.razorpay_signature
    payment.status = "paid"
    payment.paid_at = datetime.now(timezone.utc)

    repair = payment.repair_request
    repair.status = "payment_completed"
    db.add(
        RepairStatusHistory(
            repair_request_id=repair.id,
            status="payment_completed",
            note=f"Payment of ₹{float(payment.total_amount):,.2f} verified ({payment.invoice_number}).",
            updated_by_user_id=current_user.id,
        )
    )

    create_notification(
        db,
        user_id=repair.customer_id,
        title="Payment Confirmed",
        message=f"Thank you! Payment of ₹{float(payment.total_amount):,.2f} for {repair.repair_code} is confirmed (Invoice: {payment.invoice_number}).",
        category="payment",
        related_repair_id=repair.id,
    )
    if repair.technician:
        create_notification(
            db,
            user_id=repair.technician.user_id,
            title="Job Payment Completed",
            message=f"Customer completed payment for {repair.repair_code} (Repair fee: ₹{float(payment.repair_amount):,.2f}).",
            category="payment",
            related_repair_id=repair.id,
        )

    db.commit()
    loaded = _load_payment_query(db).filter(Payment.id == payment.id).first()
    return serialize_payment(loaded)


@router.get("", response_model=list[PaymentOut])
def list_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = _load_payment_query(db)
    if current_user.role == "customer":
        q = q.filter(Payment.customer_id == current_user.id)
    elif current_user.role == "technician":
        if not current_user.technician_profile:
            return []
        q = q.filter(Payment.technician_id == current_user.technician_profile.id)

    rows = q.order_by(Payment.created_at.desc()).all()
    return [serialize_payment(p) for p in rows]


@router.get("/{payment_id}/invoice", response_model=PaymentOut)
def get_invoice(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payment = _load_payment_query(db).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    if current_user.role == "customer" and payment.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized invoice access.")
    if current_user.role == "technician" and (
        not current_user.technician_profile or payment.technician_id != current_user.technician_profile.id
    ):
        raise HTTPException(status_code=403, detail="Unauthorized invoice access.")
    return serialize_payment(payment)
