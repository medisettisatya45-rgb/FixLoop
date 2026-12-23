import json
import math
from decimal import Decimal

from app.models.entities import (
    Booking,
    Complaint,
    Diagnosis,
    Payment,
    RepairRequest,
    Review,
    TechnicianProfile,
)
from app.schemas.schemas import (
    BookingOut,
    ComplaintOut,
    DiagnosisOut,
    PaymentOut,
    RepairRequestOut,
    ReviewOut,
    TechnicianCardOut,
)


def _to_float(val: Decimal | float | int | None) -> float | None:
    if val is None:
        return None
    return float(val)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 2)


def serialize_diagnosis(d: Diagnosis) -> DiagnosisOut:
    try:
        cats = json.loads(d.possible_categories) if d.possible_categories else []
    except Exception:
        cats = []
    try:
        steps = json.loads(d.recommended_steps) if d.recommended_steps else []
    except Exception:
        steps = []
    return DiagnosisOut(
        id=d.id,
        repair_request_id=d.repair_request_id,
        customer_id=d.customer_id,
        device_category=d.device_category,
        device_brand=d.device_brand,
        device_model=d.device_model,
        problem_description=d.problem_description,
        image_url=d.image_url,
        detected_issue=d.detected_issue,
        possible_categories=cats,
        explanation=d.explanation,
        estimated_cost_min=float(d.estimated_cost_min),
        estimated_cost_max=float(d.estimated_cost_max),
        recommended_steps=steps,
        diagnosis_note=d.diagnosis_note,
        confidence_score=_to_float(d.confidence_score),
        analysis_mode=d.analysis_mode,
        is_ml_model_connected=d.is_ml_model_connected,
        model_name=d.model_name,
        created_at=d.created_at,
    )


def serialize_repair(r: RepairRequest) -> RepairRequestOut:
    latest_diag = None
    if r.diagnoses:
        latest_diag = serialize_diagnosis(sorted(r.diagnoses, key=lambda x: x.created_at, reverse=True)[0])

    tech = r.technician
    tech_user = tech.user if tech else None
    has_paid = any(p.status == "paid" for p in r.payments)

    return RepairRequestOut(
        id=r.id,
        repair_code=r.repair_code,
        customer_id=r.customer_id,
        customer_name=r.customer.full_name,
        customer_email=r.customer.email,
        customer_phone=r.customer.phone,
        assigned_technician_id=r.assigned_technician_id,
        technician_name=tech_user.full_name if tech_user else None,
        technician_code=tech.technician_code if tech else None,
        technician_phone=tech_user.phone if tech_user else None,
        technician_specialization=tech.specialization if tech else None,
        device_category=r.device_category,
        device_brand=r.device_brand,
        device_model=r.device_model,
        problem_description=r.problem_description,
        purchase_year=r.purchase_year,
        customer_location=r.customer_location,
        latitude=r.latitude,
        longitude=r.longitude,
        status=r.status,
        estimated_cost_min=_to_float(r.estimated_cost_min),
        estimated_cost_max=_to_float(r.estimated_cost_max),
        final_cost=_to_float(r.final_cost),
        service_charge=float(r.service_charge),
        technician_notes=r.technician_notes,
        images=r.images,
        latest_diagnosis=latest_diag,
        status_history=r.status_history,
        has_paid_payment=has_paid,
        has_review=r.review is not None,
        created_at=r.created_at,
        updated_at=r.updated_at,
    )


def serialize_technician_card(
    tech: TechnicianProfile,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> TechnicianCardOut:
    loc = tech.location
    dist = None
    if user_lat is not None and user_lng is not None and loc is not None:
        dist = haversine_km(user_lat, user_lng, loc.latitude, loc.longitude)

    return TechnicianCardOut(
        id=tech.id,
        user_id=tech.user_id,
        technician_code=tech.technician_code,
        full_name=tech.user.full_name,
        email=tech.user.email,
        phone=tech.user.phone,
        specialization=tech.specialization,
        experience_years=tech.experience_years,
        service_location=tech.service_location,
        city=tech.city,
        bio=tech.bio,
        base_service_charge=float(tech.base_service_charge),
        is_available=tech.is_available,
        is_verified=tech.is_verified,
        approval_status=tech.approval_status,
        average_rating=_to_float(tech.average_rating),
        total_reviews=tech.total_reviews,
        completed_jobs=tech.completed_jobs,
        latitude=loc.latitude if loc else None,
        longitude=loc.longitude if loc else None,
        distance_km=dist,
    )


def serialize_booking(b: Booking) -> BookingOut:
    r = b.repair_request
    return BookingOut(
        id=b.id,
        repair_request_id=b.repair_request_id,
        repair_code=r.repair_code,
        device_summary=f"{r.device_brand} {r.device_model} ({r.device_category})",
        repair_status=r.status,
        customer_id=b.customer_id,
        customer_name=b.customer.full_name,
        customer_phone=b.customer.phone,
        technician_id=b.technician_id,
        technician_name=b.technician.user.full_name,
        technician_code=b.technician.technician_code,
        technician_specialization=b.technician.specialization,
        scheduled_date=b.scheduled_date,
        time_slot=b.time_slot,
        service_address=b.service_address,
        status=b.status,
        notes=b.notes,
        created_at=b.created_at,
    )


def serialize_payment(p: Payment) -> PaymentOut:
    r = p.repair_request
    return PaymentOut(
        id=p.id,
        invoice_number=p.invoice_number,
        repair_request_id=p.repair_request_id,
        repair_code=r.repair_code,
        device_summary=f"{r.device_brand} {r.device_model}",
        customer_id=p.customer_id,
        customer_name=p.customer.full_name,
        customer_email=p.customer.email,
        technician_id=p.technician_id,
        technician_name=p.technician.user.full_name if p.technician else None,
        repair_amount=float(p.repair_amount),
        service_charge=float(p.service_charge),
        tax_amount=float(p.tax_amount),
        total_amount=float(p.total_amount),
        currency=p.currency,
        razorpay_order_id=p.razorpay_order_id,
        razorpay_payment_id=p.razorpay_payment_id,
        payment_mode=p.payment_mode,
        status=p.status,
        failure_reason=p.failure_reason,
        paid_at=p.paid_at,
        created_at=p.created_at,
    )


def serialize_review(rev: Review) -> ReviewOut:
    return ReviewOut(
        id=rev.id,
        repair_request_id=rev.repair_request_id,
        customer_id=rev.customer_id,
        customer_name=rev.customer.full_name,
        technician_id=rev.technician_id,
        technician_name=rev.technician.user.full_name if rev.technician else None,
        rating=rev.rating,
        comment=rev.comment,
        admin_flagged=rev.admin_flagged,
        created_at=rev.created_at,
    )


def serialize_complaint(c: Complaint) -> ComplaintOut:
    return ComplaintOut(
        id=c.id,
        user_id=c.user_id,
        user_name=c.user.full_name,
        user_email=c.user.email,
        repair_request_id=c.repair_request_id,
        subject=c.subject,
        description=c.description,
        status=c.status,
        admin_response=c.admin_response,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )
