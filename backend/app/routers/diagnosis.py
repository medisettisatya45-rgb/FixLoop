import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.security import get_current_user, get_optional_user
from app.database import get_db
from app.models.entities import Diagnosis, RepairRequest, RepairStatusHistory, User
from app.schemas.schemas import DiagnosisOut
from app.services.diagnosis_service import analyze_device_problem
from app.services.notification_service import create_notification
from app.services.serializers import serialize_diagnosis
from app.services.storage_service import save_device_image

router = APIRouter(prefix="/api/diagnosis", tags=["AI Fault Diagnosis"])


@router.post("/analyze", response_model=DiagnosisOut)
async def analyze_device(
    device_category: str = Form(...),
    problem_description: str = Form(...),
    device_brand: str | None = Form(None),
    device_model: str | None = Form(None),
    repair_request_id: int | None = Form(None),
    image: UploadFile | None = File(None),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Run AI-assisted fault diagnosis. Clearly discloses demo mode if no live ML model is connected."""
    if not problem_description.strip():
        raise HTTPException(status_code=400, detail="Please describe the device issue.")

    image_url = None
    image_path = None
    if image and image.filename:
        _, image_url, _, _ = await save_device_image(image)
        image_path = get_settings().upload_path / image_url.split("/")[-1]

    result = await analyze_device_problem(
        device_category=device_category.strip(),
        device_brand=device_brand.strip() if device_brand else None,
        device_model=device_model.strip() if device_model else None,
        problem_description=problem_description.strip(),
        image_path=image_path,
    )

    if current_user is not None:
        diag = Diagnosis(
            repair_request_id=repair_request_id,
            customer_id=current_user.id,
            device_category=device_category.strip(),
            device_brand=device_brand.strip() if device_brand else None,
            device_model=device_model.strip() if device_model else None,
            problem_description=problem_description.strip(),
            image_url=image_url,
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

        if repair_request_id:
            repair = db.query(RepairRequest).filter(RepairRequest.id == repair_request_id).first()
            if repair and (repair.customer_id == current_user.id or current_user.role == "admin"):
                repair.estimated_cost_min = result.estimated_cost_min
                repair.estimated_cost_max = result.estimated_cost_max
                if repair.status == "request_received":
                    repair.status = "diagnosis_completed"
                    db.add(
                        RepairStatusHistory(
                            repair_request_id=repair.id,
                            status="diagnosis_completed",
                            note=f"Preliminary diagnosis: {result.detected_issue}",
                            updated_by_user_id=current_user.id,
                        )
                    )
                create_notification(
                    db,
                    user_id=repair.customer_id,
                    title="Diagnosis Completed",
                    message=f"{repair.repair_code}: {result.detected_issue}",
                    category="diagnosis",
                    related_repair_id=repair.id,
                )

        db.commit()
        db.refresh(diag)
        return serialize_diagnosis(diag)

    # Unauthenticated preview response (not persisted)
    from datetime import datetime, timezone

    return DiagnosisOut(
        id=0,
        repair_request_id=None,
        customer_id=0,
        device_category=device_category.strip(),
        device_brand=device_brand,
        device_model=device_model,
        problem_description=problem_description.strip(),
        image_url=image_url,
        detected_issue=result.detected_issue,
        possible_categories=result.possible_categories,
        explanation=result.explanation,
        estimated_cost_min=result.estimated_cost_min,
        estimated_cost_max=result.estimated_cost_max,
        recommended_steps=result.recommended_steps,
        diagnosis_note=result.diagnosis_note,
        confidence_score=result.confidence_score,
        analysis_mode=result.analysis_mode,
        is_ml_model_connected=result.is_ml_model_connected,
        model_name=result.model_name,
        created_at=datetime.now(timezone.utc),
    )


@router.get("/history", response_model=list[DiagnosisOut])
def diagnosis_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Diagnosis)
    if current_user.role == "customer":
        q = q.filter(Diagnosis.customer_id == current_user.id)
    rows = q.order_by(Diagnosis.created_at.desc()).limit(50).all()
    return [serialize_diagnosis(d) for d in rows]
