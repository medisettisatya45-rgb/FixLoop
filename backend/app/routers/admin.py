from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.security import require_role
from app.database import get_db
from app.models.entities import (
    Booking,
    Complaint,
    ContactMessage,
    Payment,
    RepairRequest,
    RepairStatusHistory,
    Review,
    TechnicianProfile,
    User,
)
from app.schemas.schemas import (
    AdminAssignTechnicianRequest,
    AdminDashboardOut,
    AdminTechnicianUpdateRequest,
    BookingOut,
    ComplaintOut,
    ComplaintUpdateRequest,
    PaymentOut,
    RepairRequestOut,
    ReviewOut,
    TechnicianCardOut,
    UserOut,
)
from app.services.notification_service import create_notification
from app.services.serializers import (
    serialize_booking,
    serialize_complaint,
    serialize_payment,
    serialize_repair,
    serialize_review,
    serialize_technician_card,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_role("admin"))])

CATEGORY_EWASTE_KG = {
    "Smartphones": 0.2,
    "Laptops": 2.4,
    "Tablets": 0.6,
    "Desktop Computers": 8.5,
    "Accessories": 0.25,
    "Other Electronics": 1.2,
}


@router.get("/dashboard", response_model=AdminDashboardOut)
def admin_dashboard(db: Session = Depends(get_db)):
    total_customers = db.query(func.count(User.id)).filter(User.role == "customer").scalar() or 0
    registered_technicians = db.query(func.count(TechnicianProfile.id)).scalar() or 0
    pending_technicians = (
        db.query(func.count(TechnicianProfile.id))
        .filter(TechnicianProfile.approval_status == "pending")
        .scalar()
        or 0
    )
    verified_technicians = (
        db.query(func.count(TechnicianProfile.id))
        .filter(TechnicianProfile.is_verified == True)
        .scalar()
        or 0
    )

    repairs = db.query(RepairRequest).all()
    total_repairs = len(repairs)
    active_repairs = sum(
        1
        for r in repairs
        if r.status in ("request_received", "diagnosis_completed", "technician_assigned", "repair_in_progress")
    )
    completed_repairs = sum(1 for r in repairs if r.status in ("repair_completed", "payment_completed"))

    status_breakdown: dict[str, int] = {}
    category_breakdown: dict[str, int] = {}
    ewaste_kg = 0.0
    for r in repairs:
        status_breakdown[r.status] = status_breakdown.get(r.status, 0) + 1
        category_breakdown[r.device_category] = category_breakdown.get(r.device_category, 0) + 1
        if r.status in ("repair_completed", "payment_completed"):
            ewaste_kg += CATEGORY_EWASTE_KG.get(r.device_category, 1.0)

    total_revenue = (
        db.query(func.coalesce(func.sum(Payment.total_amount), 0))
        .filter(Payment.status == "paid")
        .scalar()
        or 0
    )
    open_complaints = db.query(func.count(Complaint.id)).filter(Complaint.status != "resolved").scalar() or 0

    recent_history = (
        db.query(RepairStatusHistory)
        .options(joinedload(RepairStatusHistory.repair_request))
        .order_by(RepairStatusHistory.created_at.desc())
        .limit(10)
        .all()
    )
    recent_activity = [
        {
            "id": h.id,
            "repair_code": h.repair_request.repair_code if h.repair_request else "N/A",
            "status": h.status,
            "note": h.note,
            "created_at": h.created_at.isoformat(),
        }
        for h in recent_history
    ]

    return AdminDashboardOut(
        total_customers=total_customers,
        registered_technicians=registered_technicians,
        pending_technicians=pending_technicians,
        verified_technicians=verified_technicians,
        total_repairs=total_repairs,
        active_repairs=active_repairs,
        completed_repairs=completed_repairs,
        total_revenue=float(total_revenue),
        open_complaints=open_complaints,
        estimated_ewaste_saved_kg=round(ewaste_kg, 2),
        status_breakdown=status_breakdown,
        category_breakdown=category_breakdown,
        recent_activity=recent_activity,
    )


@router.get("/users", response_model=list[UserOut])
def admin_users(role: str | None = None, db: Session = Depends(get_db)):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    return q.order_by(User.created_at.desc()).all()


@router.get("/technicians", response_model=list[TechnicianCardOut])
def admin_technicians(db: Session = Depends(get_db)):
    techs = (
        db.query(TechnicianProfile)
        .options(joinedload(TechnicianProfile.user), joinedload(TechnicianProfile.location))
        .order_by(TechnicianProfile.created_at.desc())
        .all()
    )
    return [serialize_technician_card(t) for t in techs]


@router.patch("/technicians/{tech_id}", response_model=TechnicianCardOut)
def admin_update_technician(
    tech_id: int,
    payload: AdminTechnicianUpdateRequest,
    db: Session = Depends(get_db),
):
    tech = (
        db.query(TechnicianProfile)
        .options(joinedload(TechnicianProfile.user), joinedload(TechnicianProfile.location))
        .filter(TechnicianProfile.id == tech_id)
        .first()
    )
    if not tech:
        raise HTTPException(status_code=404, detail="Technician not found.")

    if payload.is_verified is not None:
        tech.is_verified = payload.is_verified
    if payload.approval_status is not None:
        tech.approval_status = payload.approval_status
        if payload.approval_status == "approved":
            tech.is_verified = True if payload.is_verified is None else payload.is_verified
            tech.user.is_active = True
            create_notification(
                db,
                user_id=tech.user_id,
                title="Profile Approved & Verified",
                message="Your FixLoop technician profile has been verified by admin. Customers can now book you.",
                category="account",
            )
        elif payload.approval_status == "suspended":
            tech.is_available = False
            create_notification(
                db,
                user_id=tech.user_id,
                title="Account Status Updated",
                message="Your technician profile has been temporarily suspended by admin.",
                category="account",
            )
    if payload.is_active is not None:
        tech.user.is_active = payload.is_active

    db.commit()
    db.refresh(tech)
    return serialize_technician_card(tech)


@router.get("/repairs", response_model=list[RepairRequestOut])
def admin_repairs(db: Session = Depends(get_db)):
    repairs = (
        db.query(RepairRequest)
        .options(
            joinedload(RepairRequest.customer),
            joinedload(RepairRequest.technician).joinedload(TechnicianProfile.user),
            joinedload(RepairRequest.images),
            joinedload(RepairRequest.diagnoses),
            joinedload(RepairRequest.status_history),
            joinedload(RepairRequest.payments),
            joinedload(RepairRequest.review),
        )
        .order_by(RepairRequest.created_at.desc())
        .all()
    )
    return [serialize_repair(r) for r in repairs]


@router.post("/repairs/{repair_id}/assign", response_model=RepairRequestOut)
def admin_assign_technician(
    repair_id: int,
    payload: AdminAssignTechnicianRequest,
    current_admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    repair = db.query(RepairRequest).filter(RepairRequest.id == repair_id).first()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")
    tech = (
        db.query(TechnicianProfile)
        .options(joinedload(TechnicianProfile.user))
        .filter(TechnicianProfile.id == payload.technician_id)
        .first()
    )
    if not tech:
        raise HTTPException(status_code=404, detail="Technician not found.")

    repair.assigned_technician_id = tech.id
    if repair.status in ("request_received", "diagnosis_completed"):
        repair.status = "technician_assigned"
    db.add(
        RepairStatusHistory(
            repair_request_id=repair.id,
            status="technician_assigned",
            note=payload.note or f"Assigned by admin to {tech.user.full_name} ({tech.technician_code}).",
            updated_by_user_id=current_admin.id,
        )
    )
    create_notification(
        db,
        user_id=repair.customer_id,
        title="Technician Assigned",
        message=f"Admin assigned {tech.user.full_name} to your repair {repair.repair_code}.",
        category="repair_status",
        related_repair_id=repair.id,
    )
    create_notification(
        db,
        user_id=tech.user_id,
        title="New Repair Assigned by Admin",
        message=f"You have been assigned to {repair.repair_code} ({repair.device_brand} {repair.device_model}).",
        category="repair_status",
        related_repair_id=repair.id,
    )
    db.commit()

    loaded = (
        db.query(RepairRequest)
        .options(
            joinedload(RepairRequest.customer),
            joinedload(RepairRequest.technician).joinedload(TechnicianProfile.user),
            joinedload(RepairRequest.images),
            joinedload(RepairRequest.diagnoses),
            joinedload(RepairRequest.status_history),
            joinedload(RepairRequest.payments),
            joinedload(RepairRequest.review),
        )
        .filter(RepairRequest.id == repair.id)
        .first()
    )
    return serialize_repair(loaded)


@router.get("/bookings", response_model=list[BookingOut])
def admin_bookings(db: Session = Depends(get_db)):
    rows = (
        db.query(Booking)
        .options(
            joinedload(Booking.repair_request),
            joinedload(Booking.customer),
            joinedload(Booking.technician).joinedload(TechnicianProfile.user),
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return [serialize_booking(b) for b in rows]


@router.get("/payments", response_model=list[PaymentOut])
def admin_payments(db: Session = Depends(get_db)):
    rows = (
        db.query(Payment)
        .options(
            joinedload(Payment.repair_request),
            joinedload(Payment.customer),
            joinedload(Payment.technician).joinedload(TechnicianProfile.user),
        )
        .order_by(Payment.created_at.desc())
        .all()
    )
    return [serialize_payment(p) for p in rows]


@router.get("/reviews", response_model=list[ReviewOut])
def admin_reviews(db: Session = Depends(get_db)):
    rows = (
        db.query(Review)
        .options(joinedload(Review.customer), joinedload(Review.technician).joinedload(TechnicianProfile.user))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [serialize_review(r) for r in rows]


@router.delete("/reviews/{review_id}")
def admin_delete_review(review_id: int, db: Session = Depends(get_db)):
    rev = db.query(Review).filter(Review.id == review_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found.")
    tech_id = rev.technician_id
    db.delete(rev)
    db.flush()
    avg_val, count_val = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.technician_id == tech_id)
        .first()
    )
    tech = db.query(TechnicianProfile).filter(TechnicianProfile.id == tech_id).first()
    if tech:
        tech.average_rating = round(float(avg_val), 2) if avg_val is not None else None
        tech.total_reviews = int(count_val or 0)
    db.commit()
    return {"message": "Review removed."}


@router.get("/complaints", response_model=list[ComplaintOut])
def admin_complaints(db: Session = Depends(get_db)):
    rows = db.query(Complaint).options(joinedload(Complaint.user)).order_by(Complaint.created_at.desc()).all()
    return [serialize_complaint(c) for c in rows]


@router.patch("/complaints/{complaint_id}", response_model=ComplaintOut)
def admin_update_complaint(
    complaint_id: int,
    payload: ComplaintUpdateRequest,
    db: Session = Depends(get_db),
):
    c = db.query(Complaint).options(joinedload(Complaint.user)).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    c.status = payload.status
    if payload.admin_response is not None:
        c.admin_response = payload.admin_response
    db.commit()
    db.refresh(c)
    return serialize_complaint(c)


@router.get("/contact-messages")
def admin_contact_messages(db: Session = Depends(get_db)):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(50).all()
