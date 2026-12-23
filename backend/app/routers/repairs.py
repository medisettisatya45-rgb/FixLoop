import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.database import get_db
from app.models.entities import (
    DeviceImage,
    Diagnosis,
    RepairRequest,
    RepairStatusHistory,
    TechnicianProfile,
    User,
)
from app.schemas.schemas import RepairRequestOut, RepairStatusUpdateRequest
from app.services.diagnosis_service import analyze_device_problem
from app.services.notification_service import create_notification
from app.services.serializers import serialize_repair
from app.services.storage_service import save_device_image

router = APIRouter(prefix="/api/repairs", tags=["Repair Requests"])

ALLOWED_STATUS_LABELS = {
    "request_received": "Request Received",
    "diagnosis_completed": "Diagnosis Completed",
    "technician_assigned": "Technician Assigned",
    "repair_in_progress": "Repair In Progress",
    "repair_completed": "Repair Completed",
    "payment_completed": "Payment Completed",
    "cancelled": "Cancelled",
}


def _generate_repair_code() -> str:
    year = datetime.now(timezone.utc).year
    suffix = uuid.uuid4().hex[:6].upper()
    return f"FXL-{year}-{suffix}"


def _load_repair_query(db: Session):
    return db.query(RepairRequest).options(
        joinedload(RepairRequest.customer),
        joinedload(RepairRequest.technician).joinedload(TechnicianProfile.user),
        joinedload(RepairRequest.images),
        joinedload(RepairRequest.diagnoses),
        joinedload(RepairRequest.status_history),
        joinedload(RepairRequest.payments),
        joinedload(RepairRequest.review),
    )


@router.post("", response_model=RepairRequestOut, status_code=status.HTTP_201_CREATED)
async def create_repair_request(
    device_category: str = Form(...),
    device_brand: str = Form(...),
    device_model: str = Form(...),
    problem_description: str = Form(...),
    customer_location: str = Form(...),
    purchase_year: int | None = Form(None),
    latitude: float | None = Form(None),
    longitude: float | None = Form(None),
    run_diagnosis: bool = Form(True),
    images: list[UploadFile] = File(default=[]),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role not in ("customer", "admin"):
        raise HTTPException(status_code=403, detail="Only customers can submit repair requests.")

    repair = RepairRequest(
        repair_code=_generate_repair_code(),
        customer_id=current_user.id,
        device_category=device_category.strip(),
        device_brand=device_brand.strip(),
        device_model=device_model.strip(),
        problem_description=problem_description.strip(),
        purchase_year=purchase_year,
        customer_location=customer_location.strip(),
        latitude=latitude,
        longitude=longitude,
        status="request_received",
        service_charge=249.00,
    )
    db.add(repair)
    db.flush()

    db.add(
        RepairStatusHistory(
            repair_request_id=repair.id,
            status="request_received",
            note="Repair request submitted by customer.",
            updated_by_user_id=current_user.id,
        )
    )

    saved_first_path = None
    saved_first_url = None
    for upload in images:
        if not upload or not upload.filename:
            continue
        original_name, file_url, mime_type, size_bytes = await save_device_image(upload)
        db.add(
            DeviceImage(
                repair_request_id=repair.id,
                file_name=original_name,
                file_url=file_url,
                mime_type=mime_type,
                file_size_bytes=size_bytes,
            )
        )
        if not saved_first_url:
            saved_first_url = file_url
            from app.config import get_settings
            saved_first_path = get_settings().upload_path / file_url.split("/")[-1]

    create_notification(
        db,
        user_id=current_user.id,
        title="Repair Request Submitted",
        message=f"Your request {repair.repair_code} for {repair.device_brand} {repair.device_model} has been received.",
        category="repair",
        related_repair_id=repair.id,
    )

    if run_diagnosis:
        result = await analyze_device_problem(
            device_category=repair.device_category,
            device_brand=repair.device_brand,
            device_model=repair.device_model,
            problem_description=repair.problem_description,
            image_path=saved_first_path,
        )
        diag = Diagnosis(
            repair_request_id=repair.id,
            customer_id=current_user.id,
            device_category=repair.device_category,
            device_brand=repair.device_brand,
            device_model=repair.device_model,
            problem_description=repair.problem_description,
            image_url=saved_first_url,
            detected_issue=result.detected_issue,
            possible_categories=json.dumps(result.possible_categories),
            explanation=result.explanation,
            estimated_cost_min=result.estimated_cost_min,
            estimated_cost_max=result.estimated_cost_max,
            recommended_steps=json.dumps(result.recommended_steps),
            diagnosis_note=result.diagnosis_note,
            confidence_score=result.confidence_score,
            analysis_mode=result.analysis_mode,
            is_ml_model_connected=result.is_ml_model_connected,
            model_name=result.model_name,
        )
        db.add(diag)
        repair.estimated_cost_min = result.estimated_cost_min
        repair.estimated_cost_max = result.estimated_cost_max
        repair.status = "diagnosis_completed"
        db.add(
            RepairStatusHistory(
                repair_request_id=repair.id,
                status="diagnosis_completed",
                note=f"Preliminary diagnosis completed: {result.detected_issue}",
                updated_by_user_id=current_user.id,
            )
        )
        create_notification(
            db,
            user_id=current_user.id,
            title="Preliminary Diagnosis Completed",
            message=f"{repair.repair_code}: {result.detected_issue} (Est. ₹{int(result.estimated_cost_min):,}–₹{int(result.estimated_cost_max):,}).",
            category="diagnosis",
            related_repair_id=repair.id,
        )

    db.commit()
    loaded = _load_repair_query(db).filter(RepairRequest.id == repair.id).first()
    return serialize_repair(loaded)


@router.get("", response_model=list[RepairRequestOut])
def list_repairs(
    scope: str | None = Query(default=None, description="For technicians: available | assigned | all"),
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = _load_repair_query(db)

    if current_user.role == "customer":
        q = q.filter(RepairRequest.customer_id == current_user.id)
    elif current_user.role == "technician":
        tp = current_user.technician_profile
        if not tp:
            return []
        if scope == "available":
            q = q.filter(
                RepairRequest.assigned_technician_id.is_(None),
                RepairRequest.status.in_(["request_received", "diagnosis_completed"]),
            )
        elif scope == "assigned":
            q = q.filter(RepairRequest.assigned_technician_id == tp.id)
        else:
            q = q.filter(
                (RepairRequest.assigned_technician_id == tp.id)
                | (
                    RepairRequest.assigned_technician_id.is_(None)
                    & RepairRequest.status.in_(["request_received", "diagnosis_completed"])
                )
            )

    if status_filter:
        q = q.filter(RepairRequest.status == status_filter)

    repairs = q.order_by(RepairRequest.created_at.desc()).all()
    return [serialize_repair(r) for r in repairs]


@router.get("/{repair_identifier}", response_model=RepairRequestOut)
def get_repair(
    repair_identifier: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = _load_repair_query(db)
    if repair_identifier.isdigit():
        repair = q.filter(RepairRequest.id == int(repair_identifier)).first()
    else:
        repair = q.filter(RepairRequest.repair_code == repair_identifier.upper()).first()

    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")

    if current_user.role == "customer" and repair.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have access to this repair request.")
    if current_user.role == "technician":
        tp = current_user.technician_profile
        if not tp:
            raise HTTPException(status_code=403, detail="Technician profile not found.")
        if repair.assigned_technician_id not in (None, tp.id):
            raise HTTPException(status_code=403, detail="This repair request is assigned to another technician.")

    return serialize_repair(repair)


@router.patch("/{repair_id}/status", response_model=RepairRequestOut)
def update_repair_status(
    repair_id: int,
    payload: RepairStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repair = _load_repair_query(db).filter(RepairRequest.id == repair_id).first()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair request not found.")

    if current_user.role == "customer":
        if repair.customer_id != current_user.id or payload.status != "cancelled":
            raise HTTPException(status_code=403, detail="Customers may only cancel their own open requests.")
    elif current_user.role == "technician":
        tp = current_user.technician_profile
        if not tp:
            raise HTTPException(status_code=403, detail="Technician profile not found.")
        if repair.assigned_technician_id is None and payload.status == "technician_assigned":
            repair.assigned_technician_id = tp.id
        elif repair.assigned_technician_id != tp.id:
            raise HTTPException(status_code=403, detail="You can only update jobs assigned to you.")

    previous_status = repair.status
    repair.status = payload.status

    if payload.final_cost is not None and current_user.role in ("technician", "admin"):
        repair.final_cost = payload.final_cost
    if payload.technician_notes is not None and current_user.role in ("technician", "admin"):
        repair.technician_notes = payload.technician_notes

    if payload.status == "repair_completed" and previous_status != "repair_completed" and repair.technician:
        repair.technician.completed_jobs = (repair.technician.completed_jobs or 0) + 1

    label = ALLOWED_STATUS_LABELS.get(payload.status, payload.status)
    note_text = payload.note or f"Status updated to {label}."
    if payload.final_cost is not None:
        note_text = f"{note_text} Final confirmed repair cost: ₹{payload.final_cost:,.2f}."

    db.add(
        RepairStatusHistory(
            repair_request_id=repair.id,
            status=payload.status,
            note=note_text,
            updated_by_user_id=current_user.id,
        )
    )

    if payload.status == "technician_assigned":
        title = "Technician Assigned"
        msg = f"{repair.repair_code} has been assigned to a FixLoop technician."
    elif payload.status == "repair_in_progress":
        title = "Repair Started"
        msg = f"Repair work has started on {repair.repair_code}."
    elif payload.status == "repair_completed":
        title = "Repair Completed"
        msg = f"Your device repair ({repair.repair_code}) is complete. Please proceed to payment."
    else:
        title = f"Status Updated: {label}"
        msg = f"{repair.repair_code}: {note_text}"

    create_notification(
        db,
        user_id=repair.customer_id,
        title=title,
        message=msg,
        category="repair_status",
        related_repair_id=repair.id,
    )

    db.commit()
    loaded = _load_repair_query(db).filter(RepairRequest.id == repair.id).first()
    return serialize_repair(loaded)
