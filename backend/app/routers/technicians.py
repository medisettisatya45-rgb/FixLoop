from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import Review, TechnicianProfile
from app.schemas.schemas import TechnicianCardOut, TechnicianDetailOut
from app.services.serializers import serialize_review, serialize_technician_card

router = APIRouter(prefix="/api/technicians", tags=["Technicians"])


def _base_tech_query(db: Session):
    return (
        db.query(TechnicianProfile)
        .options(
            joinedload(TechnicianProfile.user),
            joinedload(TechnicianProfile.location),
        )
        .filter(TechnicianProfile.approval_status != "suspended")
    )


@router.get("", response_model=list[TechnicianCardOut])
def list_technicians(
    specialization: str | None = Query(default=None),
    city: str | None = Query(default=None),
    search: str | None = Query(default=None),
    available_only: bool = Query(default=False),
    verified_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = _base_tech_query(db)
    if specialization and specialization != "All":
        q = q.filter(TechnicianProfile.specialization.ilike(f"%{specialization}%"))
    if city:
        q = q.filter(
            (TechnicianProfile.city.ilike(f"%{city}%"))
            | (TechnicianProfile.service_location.ilike(f"%{city}%"))
        )
    if available_only:
        q = q.filter(TechnicianProfile.is_available == True)
    if verified_only:
        q = q.filter(TechnicianProfile.is_verified == True)

    techs = q.order_by(TechnicianProfile.is_verified.desc(), TechnicianProfile.completed_jobs.desc()).all()
    cards = [serialize_technician_card(t) for t in techs]
    if search:
        s = search.lower()
        cards = [
            c
            for c in cards
            if s in c.full_name.lower()
            or s in c.specialization.lower()
            or s in c.service_location.lower()
            or s in (c.city or "").lower()
        ]
    return cards


@router.get("/nearby", response_model=list[TechnicianCardOut])
def nearby_technicians(
    lat: float = Query(..., description="Customer latitude"),
    lng: float = Query(..., description="Customer longitude"),
    radius_km: float = Query(default=50.0, ge=1, le=500),
    specialization: str | None = Query(default=None),
    available_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = _base_tech_query(db)
    if specialization and specialization != "All":
        q = q.filter(TechnicianProfile.specialization.ilike(f"%{specialization}%"))
    if available_only:
        q = q.filter(TechnicianProfile.is_available == True)

    techs = q.all()
    results = []
    for t in techs:
        card = serialize_technician_card(t, user_lat=lat, user_lng=lng)
        if card.distance_km is None or card.distance_km <= radius_km:
            results.append(card)
    results.sort(key=lambda c: c.distance_km if c.distance_km is not None else 9999)
    return results


@router.get("/{tech_id}", response_model=TechnicianDetailOut)
def get_technician(tech_id: int, db: Session = Depends(get_db)):
    tech = _base_tech_query(db).filter(TechnicianProfile.id == tech_id).first()
    if not tech:
        raise HTTPException(status_code=404, detail="Technician not found.")

    reviews = (
        db.query(Review)
        .options(joinedload(Review.customer), joinedload(Review.technician).joinedload(TechnicianProfile.user))
        .filter(Review.technician_id == tech.id)
        .order_by(Review.created_at.desc())
        .limit(20)
        .all()
    )
    card = serialize_technician_card(tech)
    return TechnicianDetailOut(**card.model_dump(), recent_reviews=[serialize_review(r) for r in reviews])
