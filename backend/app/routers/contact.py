from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database import get_db
from app.models.entities import Complaint, ContactMessage, User
from app.schemas.schemas import ComplaintCreateRequest, ComplaintOut, ContactCreateRequest
from app.services.serializers import serialize_complaint

router = APIRouter(tags=["Contact & Support"])


@router.post("/api/contact", status_code=status.HTTP_201_CREATED)
def submit_contact_message(payload: ContactCreateRequest, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.lower(),
        phone=payload.phone.strip() if payload.phone else None,
        subject=payload.subject.strip(),
        message=payload.message.strip(),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "message": "Thank you for contacting FixLoop. Our team will respond shortly."}


@router.post("/api/complaints", response_model=ComplaintOut, status_code=status.HTTP_201_CREATED)
def submit_complaint(
    payload: ComplaintCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = Complaint(
        user_id=current_user.id,
        repair_request_id=payload.repair_request_id,
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        status="open",
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return serialize_complaint(c)
