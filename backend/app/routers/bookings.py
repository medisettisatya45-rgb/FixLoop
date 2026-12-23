from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.database import get_db
from app.models.entities import (
    Booking,
    RepairRequest,
    RepairStatusHistory,
    TechnicianProfile,
    User,
)
from app.schemas.schemas import BookingActionRequest, BookingCreateRequest, BookingOut
from app.services.notification_service import create_notification
from app.services.serializers import serialize_booking

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


def _load_booking_query(db: Session):
    return db.query(Booking).options(
        joinedload(Booking.repair_request),
        joinedload(Booking.customer),
        joinedload(Booking.technician).joinedload(TechnicianProfile.user),
    )


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role not in ("customer", "admin"):
        raise HTTPException(status_code=403, detail="Only customers can book technicians.")

    repair = db.query(RepairRequest).filter(RepairRequest.id == payload.repair_request_id).first()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")
    if current_user.role == "customer" and repair.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only book technicians for your own repair requests.")

    tech = (
        db.query(TechnicianProfile)
        .options(joinedload(TechnicianProfile.user))
        .filter(TechnicianProfile.id == payload.technician_id)
        .first()
    )
    if not tech or tech.approval_status == "suspended":
        raise HTTPException(status_code=404, detail="Selected technician is unavailable.")

    booking = Booking(
        repair_request_id=repair.id,
        customer_id=repair.customer_id,
        technician_id=tech.id,
        scheduled_date=payload.scheduled_date,
        time_slot=payload.time_slot,
        service_address=payload.service_address.strip(),
        status="confirmed",
        notes=payload.notes,
    )
    db.add(booking)

    repair.assigned_technician_id = tech.id
    repair.service_charge = tech.base_service_charge
    if repair.status in ("request_received", "diagnosis_completed"):
        repair.status = "technician_assigned"
        db.add(
            RepairStatusHistory(
                repair_request_id=repair.id,
                status="technician_assigned",
                note=f"Booked technician {tech.user.full_name} ({tech.technician_code}) for {payload.scheduled_date} at {payload.time_slot}.",
                updated_by_user_id=current_user.id,
            )
        )

    create_notification(
        db,
        user_id=repair.customer_id,
        title="Booking Confirmed",
        message=f"Your repair {repair.repair_code} is booked with {tech.user.full_name} on {payload.scheduled_date} ({payload.time_slot}).",
        category="booking",
        related_repair_id=repair.id,
    )
    create_notification(
        db,
        user_id=tech.user_id,
        title="New Repair Booking Assigned",
        message=f"You have been booked for {repair.repair_code} ({repair.device_brand} {repair.device_model}) on {payload.scheduled_date} ({payload.time_slot}).",
        category="booking",
        related_repair_id=repair.id,
    )

    db.commit()
    loaded = _load_booking_query(db).filter(Booking.id == booking.id).first()
    return serialize_booking(loaded)


@router.get("", response_model=list[BookingOut])
def list_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = _load_booking_query(db)
    if current_user.role == "customer":
        q = q.filter(Booking.customer_id == current_user.id)
    elif current_user.role == "technician":
        tp = current_user.technician_profile
        if not tp:
            return []
        q = q.filter(Booking.technician_id == tp.id)

    rows = q.order_by(Booking.scheduled_date.desc(), Booking.created_at.desc()).all()
    return [serialize_booking(b) for b in rows]


@router.patch("/{booking_id}", response_model=BookingOut)
def update_booking_status(
    booking_id: int,
    payload: BookingActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = _load_booking_query(db).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    if current_user.role == "customer" and (booking.customer_id != current_user.id or payload.status != "cancelled"):
        raise HTTPException(status_code=403, detail="Unauthorized booking action.")
    if current_user.role == "technician":
        if not current_user.technician_profile or booking.technician_id != current_user.technician_profile.id:
            raise HTTPException(status_code=403, detail="Unauthorized booking action.")

    booking.status = payload.status
    if payload.notes:
        booking.notes = payload.notes

    repair = booking.repair_request
    if payload.status == "rejected" and repair.assigned_technician_id == booking.technician_id:
        repair.assigned_technician_id = None
        repair.status = "diagnosis_completed"
        db.add(
            RepairStatusHistory(
                repair_request_id=repair.id,
                status="diagnosis_completed",
                note="Technician declined the booking. Ready to assign another technician.",
                updated_by_user_id=current_user.id,
            )
        )
        create_notification(
            db,
            user_id=repair.customer_id,
            title="Booking Declined",
            message=f"The technician was unavailable for {repair.repair_code}. Please select another nearby technician.",
            category="booking",
            related_repair_id=repair.id,
        )
    elif payload.status == "confirmed":
        create_notification(
            db,
            user_id=repair.customer_id,
            title="Technician Accepted Booking",
            message=f"{booking.technician.user.full_name} confirmed your booking for {repair.repair_code}.",
            category="booking",
            related_repair_id=repair.id,
        )

    db.commit()
    loaded = _load_booking_query(db).filter(Booking.id == booking.id).first()
    return serialize_booking(loaded)
