from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

RoleType = Literal["customer", "technician", "admin"]
RepairStatusType = Literal[
    "request_received",
    "diagnosis_completed",
    "technician_assigned",
    "repair_in_progress",
    "repair_completed",
    "payment_completed",
    "cancelled",
]


# ---------------------------------------------------------------------------
# Auth & User Schemas
# ---------------------------------------------------------------------------
class CustomerRegisterRequest(BaseModel):
    role: Literal["customer"] = "customer"
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str | None = None
    default_address: str | None = None
    city: str | None = None


class TechnicianRegisterRequest(BaseModel):
    role: Literal["technician"] = "technician"
    full_name: str = Field(..., min_length=2, max_length=150)
    technician_code: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    specialization: str = Field(..., min_length=2, max_length=100)
    experience_years: int = Field(..., ge=0, le=60)
    service_location: str = Field(..., min_length=2, max_length=255)
    city: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    base_service_charge: float = Field(default=299.0, ge=0)
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str | None = None


class LoginRequest(BaseModel):
    identifier: str | None = None  # email, technician_code, or admin_code
    email: str | None = None
    admin_code: str | None = None
    password: str = Field(..., min_length=1)
    expected_role: RoleType | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = None
    default_address: str | None = None
    city: str | None = None
    state: str | None = None
    pincode: str | None = None
    specialization: str | None = None
    experience_years: int | None = Field(default=None, ge=0, le=60)
    service_location: str | None = None
    bio: str | None = None
    base_service_charge: float | None = Field(default=None, ge=0)
    is_available: bool | None = None
    latitude: float | None = None
    longitude: float | None = None


class CustomerProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    default_address: str | None = None
    city: str | None = None
    state: str | None = None
    pincode: str | None = None
    latitude: float | None = None
    longitude: float | None = None


class TechnicianLocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    address: str
    city: str | None = None
    latitude: float
    longitude: float
    service_radius_km: float


class TechnicianProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    technician_code: str
    specialization: str
    experience_years: int
    service_location: str
    city: str | None = None
    bio: str | None = None
    base_service_charge: float
    is_available: bool
    is_verified: bool
    approval_status: str
    average_rating: float | None = None
    total_reviews: int
    completed_jobs: int
    location: TechnicianLocationOut | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    phone: str | None = None
    role: str
    admin_code: str | None = None
    is_active: bool
    created_at: datetime
    customer_profile: CustomerProfileOut | None = None
    technician_profile: TechnicianProfileOut | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------------------------------------------------------------------------
# Technicians Directory
# ---------------------------------------------------------------------------
class TechnicianCardOut(BaseModel):
    id: int
    user_id: int
    technician_code: str
    full_name: str
    email: str
    phone: str | None = None
    specialization: str
    experience_years: int
    service_location: str
    city: str | None = None
    bio: str | None = None
    base_service_charge: float
    is_available: bool
    is_verified: bool
    approval_status: str
    average_rating: float | None = None
    total_reviews: int
    completed_jobs: int
    latitude: float | None = None
    longitude: float | None = None
    distance_km: float | None = None


class ReviewOut(BaseModel):
    id: int
    repair_request_id: int
    customer_id: int
    customer_name: str
    technician_id: int
    technician_name: str | None = None
    rating: int
    comment: str | None = None
    admin_flagged: bool = False
    created_at: datetime


class TechnicianDetailOut(TechnicianCardOut):
    recent_reviews: list[ReviewOut] = []


# ---------------------------------------------------------------------------
# Repair Requests, Images, Status History
# ---------------------------------------------------------------------------
class DeviceImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    file_name: str
    file_url: str
    mime_type: str
    file_size_bytes: int
    uploaded_at: datetime


class StatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    status: str
    note: str | None = None
    created_at: datetime


class DiagnosisOut(BaseModel):
    id: int
    repair_request_id: int | None = None
    customer_id: int
    device_category: str
    device_brand: str | None = None
    device_model: str | None = None
    problem_description: str
    image_url: str | None = None
    detected_issue: str
    possible_categories: list[str]
    explanation: str
    estimated_cost_min: float
    estimated_cost_max: float
    recommended_steps: list[str]
    diagnosis_note: str
    confidence_score: float | None = None
    analysis_mode: str
    is_ml_model_connected: bool
    model_name: str | None = None
    created_at: datetime


class RepairStatusUpdateRequest(BaseModel):
    status: RepairStatusType
    note: str | None = None
    final_cost: float | None = Field(default=None, ge=0)
    technician_notes: str | None = None


class RepairRequestOut(BaseModel):
    id: int
    repair_code: str
    customer_id: int
    customer_name: str
    customer_email: str
    customer_phone: str | None = None
    assigned_technician_id: int | None = None
    technician_name: str | None = None
    technician_code: str | None = None
    technician_phone: str | None = None
    technician_specialization: str | None = None
    device_category: str
    device_brand: str
    device_model: str
    problem_description: str
    purchase_year: int | None = None
    customer_location: str
    latitude: float | None = None
    longitude: float | None = None
    status: str
    estimated_cost_min: float | None = None
    estimated_cost_max: float | None = None
    final_cost: float | None = None
    service_charge: float
    technician_notes: str | None = None
    images: list[DeviceImageOut] = []
    latest_diagnosis: DiagnosisOut | None = None
    status_history: list[StatusHistoryOut] = []
    has_paid_payment: bool = False
    has_review: bool = False
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Bookings
# ---------------------------------------------------------------------------
class BookingCreateRequest(BaseModel):
    repair_request_id: int
    technician_id: int
    scheduled_date: date
    time_slot: str = Field(..., min_length=3, max_length=50)
    service_address: str = Field(..., min_length=5, max_length=500)
    notes: str | None = None


class BookingActionRequest(BaseModel):
    status: Literal["confirmed", "rejected", "completed", "cancelled"]
    notes: str | None = None


class BookingOut(BaseModel):
    id: int
    repair_request_id: int
    repair_code: str
    device_summary: str
    repair_status: str
    customer_id: int
    customer_name: str
    customer_phone: str | None = None
    technician_id: int
    technician_name: str
    technician_code: str
    technician_specialization: str
    scheduled_date: date
    time_slot: str
    service_address: str
    status: str
    notes: str | None = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Payments
# ---------------------------------------------------------------------------
class PaymentCreateOrderRequest(BaseModel):
    repair_request_id: int


class PaymentVerifyRequest(BaseModel):
    payment_record_id: int
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    simulate_failure: bool = False
    failure_reason: str | None = None


class PaymentOrderResponse(BaseModel):
    payment_record_id: int
    invoice_number: str
    repair_request_id: int
    repair_code: str
    order_id: str
    amount_paise: int
    currency: str
    key_id: str
    mode: str
    repair_amount: float
    service_charge: float
    tax_amount: float
    total_amount: float
    demo_payment_id: str | None = None
    demo_signature: str | None = None


class PaymentOut(BaseModel):
    id: int
    invoice_number: str
    repair_request_id: int
    repair_code: str
    device_summary: str
    customer_id: int
    customer_name: str
    customer_email: str
    technician_id: int | None = None
    technician_name: str | None = None
    repair_amount: float
    service_charge: float
    tax_amount: float
    total_amount: float
    currency: str
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    payment_mode: str
    status: str
    failure_reason: str | None = None
    paid_at: datetime | None = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Reviews, Notifications, Complaints, Contact
# ---------------------------------------------------------------------------
class ReviewCreateRequest(BaseModel):
    repair_request_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1000)


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    message: str
    category: str
    channel: str
    related_repair_id: int | None = None
    is_read: bool
    created_at: datetime


class ComplaintCreateRequest(BaseModel):
    repair_request_id: int | None = None
    subject: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=2000)


class ComplaintUpdateRequest(BaseModel):
    status: Literal["open", "in_review", "resolved"]
    admin_response: str | None = None


class ComplaintOut(BaseModel):
    id: int
    user_id: int
    user_name: str
    user_email: str
    repair_request_id: int | None = None
    subject: str
    description: str
    status: str
    admin_response: str | None = None
    created_at: datetime
    updated_at: datetime


class ContactCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str | None = None
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=2000)


# ---------------------------------------------------------------------------
# Admin Schemas
# ---------------------------------------------------------------------------
class AdminTechnicianUpdateRequest(BaseModel):
    is_verified: bool | None = None
    approval_status: Literal["pending", "approved", "suspended"] | None = None
    is_active: bool | None = None


class AdminAssignTechnicianRequest(BaseModel):
    technician_id: int
    note: str | None = None


class AdminDashboardOut(BaseModel):
    total_customers: int
    registered_technicians: int
    pending_technicians: int
    verified_technicians: int
    total_repairs: int
    active_repairs: int
    completed_repairs: int
    total_revenue: float
    open_complaints: int
    estimated_ewaste_saved_kg: float
    status_breakdown: dict[str, int]
    category_breakdown: dict[str, int]
    recent_activity: list[dict[str, Any]]
