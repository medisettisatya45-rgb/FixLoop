from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.database import get_db
from app.models.entities import RepairRequest, Review, TechnicianProfile, User
from app.schemas.schemas import ReviewCreateRequest, ReviewOut
from app.services.serializers import serialize_review

router = APIRouter(prefix="/api/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repair = db.query(RepairRequest).filter(RepairRequest.id == payload.repair_request_id).first()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")
    if repair.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only review your own completed repairs.")
    if repair.status not in ("repair_completed", "payment_completed"):
        raise HTTPException(status_code=400, detail="You can submit a review once the repair is completed.")
    if not repair.assigned_technician_id:
        raise HTTPException(status_code=400, detail="No technician is assigned to this repair.")
    if db.query(Review).filter(Review.repair_request_id == repair.id).first():
        raise HTTPException(status_code=409, detail="You have already submitted a review for this repair.")

    review = Review(
        repair_request_id=repair.id,
        customer_id=current_user.id,
        technician_id=repair.assigned_technician_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    db.flush()

    # Recalculate real average rating from database reviews
    avg_val, count_val = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.technician_id == repair.assigned_technician_id)
        .first()
    )
    tech = db.query(TechnicianProfile).filter(TechnicianProfile.id == repair.assigned_technician_id).first()
    if tech:
        tech.average_rating = round(float(avg_val), 2) if avg_val is not None else None
        tech.total_reviews = int(count_val or 0)

    db.commit()
    loaded = (
        db.query(Review)
        .options(joinedload(Review.customer), joinedload(Review.technician).joinedload(TechnicianProfile.user))
        .filter(Review.id == review.id)
        .first()
    )
    return serialize_review(loaded)


@router.get("", response_model=list[ReviewOut])
def list_reviews(
    technician_id: int | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Review).options(
        joinedload(Review.customer),
        joinedload(Review.technician).joinedload(TechnicianProfile.user),
    )
    if technician_id is not None:
        q = q.filter(Review.technician_id == technician_id)
    rows = q.order_by(Review.created_at.desc()).limit(50).all()
    return [serialize_review(r) for r in rows]
