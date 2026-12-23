from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=True)
    role = Column(String(20), nullable=False, index=True)  # customer | technician | admin
    admin_code = Column(String(50), unique=True, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer_profile = relationship("CustomerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    technician_profile = relationship("TechnicianProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    repair_requests = relationship("RepairRequest", back_populates="customer", foreign_keys="RepairRequest.customer_id")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class CustomerProfile(Base):
    __tablename__ = "customer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    default_address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    pincode = Column(String(20), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="customer_profile")


class TechnicianProfile(Base):
    __tablename__ = "technician_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    technician_code = Column(String(50), unique=True, index=True, nullable=False)
    specialization = Column(String(100), nullable=False)
    experience_years = Column(Integer, default=0, nullable=False)
    service_location = Column(String(255), nullable=False)
    city = Column(String(100), nullable=True)
    bio = Column(Text, nullable=True)
    base_service_charge = Column(Numeric(10, 2), default=299.00, nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    approval_status = Column(String(20), default="pending", nullable=False)  # pending | approved | suspended
    average_rating = Column(Numeric(3, 2), nullable=True)
    total_reviews = Column(Integer, default=0, nullable=False)
    completed_jobs = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="technician_profile")
    location = relationship("TechnicianLocation", back_populates="technician", uselist=False, cascade="all, delete-orphan")
    assigned_repairs = relationship("RepairRequest", back_populates="technician", foreign_keys="RepairRequest.assigned_technician_id")
    bookings = relationship("Booking", back_populates="technician")
    reviews = relationship("Review", back_populates="technician")


class TechnicianLocation(Base):
    __tablename__ = "technician_locations"

    id = Column(Integer, primary_key=True, index=True)
    technician_id = Column(Integer, ForeignKey("technician_profiles.id", ondelete="CASCADE"), unique=True, nullable=False)
    address = Column(Text, nullable=False)
    city = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    service_radius_km = Column(Numeric(6, 2), default=15.0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    technician = relationship("TechnicianProfile", back_populates="location")


class RepairRequest(Base):
    __tablename__ = "repair_requests"

    id = Column(Integer, primary_key=True, index=True)
    repair_code = Column(String(40), unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_technician_id = Column(Integer, ForeignKey("technician_profiles.id", ondelete="SET NULL"), nullable=True, index=True)
    device_category = Column(String(80), nullable=False)
    device_brand = Column(String(100), nullable=False)
    device_model = Column(String(150), nullable=False)
    problem_description = Column(Text, nullable=False)
    purchase_year = Column(Integer, nullable=True)
    customer_location = Column(Text, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    status = Column(String(40), default="request_received", nullable=False, index=True)
    estimated_cost_min = Column(Numeric(10, 2), nullable=True)
    estimated_cost_max = Column(Numeric(10, 2), nullable=True)
    final_cost = Column(Numeric(10, 2), nullable=True)
    service_charge = Column(Numeric(10, 2), default=249.00, nullable=False)
    technician_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("User", back_populates="repair_requests", foreign_keys=[customer_id])
    technician = relationship("TechnicianProfile", back_populates="assigned_repairs", foreign_keys=[assigned_technician_id])
    images = relationship("DeviceImage", back_populates="repair_request", cascade="all, delete-orphan")
    diagnoses = relationship("Diagnosis", back_populates="repair_request", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="repair_request", cascade="all, delete-orphan")
    status_history = relationship("RepairStatusHistory", back_populates="repair_request", cascade="all, delete-orphan", order_by="RepairStatusHistory.created_at")
    payments = relationship("Payment", back_populates="repair_request", cascade="all, delete-orphan")
    review = relationship("Review", back_populates="repair_request", uselist=False, cascade="all, delete-orphan")


class DeviceImage(Base):
    __tablename__ = "device_images"

    id = Column(Integer, primary_key=True, index=True)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    file_url = Column(String(500), nullable=False)
    mime_type = Column(String(80), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    uploaded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="images")


class Diagnosis(Base):
    __tablename__ = "diagnoses"

    id = Column(Integer, primary_key=True, index=True)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    device_category = Column(String(80), nullable=False)
    device_brand = Column(String(100), nullable=True)
    device_model = Column(String(150), nullable=True)
    problem_description = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=True)
    detected_issue = Column(String(255), nullable=False)
    possible_categories = Column(Text, nullable=False)  # JSON string
    explanation = Column(Text, nullable=False)
    estimated_cost_min = Column(Numeric(10, 2), nullable=False)
    estimated_cost_max = Column(Numeric(10, 2), nullable=False)
    recommended_steps = Column(Text, nullable=False)  # JSON string
    diagnosis_note = Column(Text, nullable=False)
    confidence_score = Column(Numeric(5, 2), nullable=True)  # NULL in demo mode
    analysis_mode = Column(String(40), default="demo_heuristic", nullable=False)
    is_ml_model_connected = Column(Boolean, default=False, nullable=False)
    model_name = Column(String(120), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="diagnoses")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    technician_id = Column(Integer, ForeignKey("technician_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    scheduled_date = Column(Date, nullable=False)
    time_slot = Column(String(50), nullable=False)
    service_address = Column(Text, nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending | confirmed | rejected | completed | cancelled
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="bookings")
    customer = relationship("User", foreign_keys=[customer_id])
    technician = relationship("TechnicianProfile", back_populates="bookings")


class RepairStatusHistory(Base):
    __tablename__ = "repair_status_history"

    id = Column(Integer, primary_key=True, index=True)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(40), nullable=False)
    note = Column(Text, nullable=True)
    updated_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="status_history")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(50), unique=True, index=True, nullable=False)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    technician_id = Column(Integer, ForeignKey("technician_profiles.id", ondelete="SET NULL"), nullable=True)
    repair_amount = Column(Numeric(10, 2), nullable=False)
    service_charge = Column(Numeric(10, 2), default=0.00, nullable=False)
    tax_amount = Column(Numeric(10, 2), default=0.00, nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(10), default="INR", nullable=False)
    razorpay_order_id = Column(String(100), unique=True, nullable=True)
    razorpay_payment_id = Column(String(100), nullable=True)
    razorpay_signature = Column(String(255), nullable=True)
    payment_mode = Column(String(30), default="demo_razorpay", nullable=False)  # razorpay | demo_razorpay
    status = Column(String(30), default="created", nullable=False)  # created | paid | failed | refunded
    failure_reason = Column(Text, nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="payments")
    customer = relationship("User", foreign_keys=[customer_id])
    technician = relationship("TechnicianProfile", foreign_keys=[technician_id])


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="CASCADE"), unique=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    technician_id = Column(Integer, ForeignKey("technician_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    admin_flagged = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    repair_request = relationship("RepairRequest", back_populates="review")
    customer = relationship("User", foreign_keys=[customer_id])
    technician = relationship("TechnicianProfile", back_populates="reviews")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(40), default="general", nullable=False)
    channel = Column(String(20), default="in_app", nullable=False)
    related_repair_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="SET NULL"), nullable=True)
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    repair_request_id = Column(Integer, ForeignKey("repair_requests.id", ondelete="SET NULL"), nullable=True)
    subject = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(30), default="open", nullable=False)  # open | in_review | resolved
    admin_response = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    subject = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
