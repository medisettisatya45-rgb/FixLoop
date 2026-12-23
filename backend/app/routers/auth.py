from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models.entities import CustomerProfile, TechnicianLocation, TechnicianProfile, User
from app.schemas.schemas import (
    ChangePasswordRequest,
    CustomerRegisterRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    TechnicianRegisterRequest,
    TokenResponse,
    UserOut,
)
from app.services.notification_service import create_notification

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
settings = get_settings()

DEFAULT_CITY_COORDS = {
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "chennai": (13.0827, 80.2707),
    "hyderabad": (17.3850, 78.4867),
    "pune": (18.5204, 73.8567),
    "kochi": (9.9312, 76.2673),
    "kolkata": (22.5726, 88.3639),
}


def _resolve_coords(city: str | None, location: str, lat: float | None, lng: float | None) -> tuple[float, float]:
    if lat is not None and lng is not None:
        return lat, lng
    haystack = f"{city or ''} {location}".lower()
    for key, coords in DEFAULT_CITY_COORDS.items():
        if key in haystack:
            return coords
    return 12.9716, 77.5946


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: CustomerRegisterRequest | TechnicianRegisterRequest,
    db: Session = Depends(get_db),
):
    """Register a customer or technician account. Admin accounts cannot be created publicly."""
    if payload.confirm_password is not None and payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    if isinstance(payload, TechnicianRegisterRequest):
        code = payload.technician_code.strip().upper()
        if db.query(TechnicianProfile).filter(TechnicianProfile.technician_code == code).first():
            raise HTTPException(status_code=409, detail="Technician ID is already registered.")

        user = User(
            email=payload.email.lower(),
            password_hash=hash_password(payload.password),
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip(),
            role="technician",
            is_active=True,
        )
        db.add(user)
        db.flush()

        tech_profile = TechnicianProfile(
            user_id=user.id,
            technician_code=code,
            specialization=payload.specialization.strip(),
            experience_years=payload.experience_years,
            service_location=payload.service_location.strip(),
            city=(payload.city or payload.service_location.split(",")[-1]).strip(),
            base_service_charge=payload.base_service_charge,
            is_available=True,
            is_verified=False,
            approval_status="pending",
            average_rating=None,
            total_reviews=0,
            completed_jobs=0,
        )
        db.add(tech_profile)
        db.flush()

        lat, lng = _resolve_coords(tech_profile.city, tech_profile.service_location, payload.latitude, payload.longitude)
        db.add(
            TechnicianLocation(
                technician_id=tech_profile.id,
                address=tech_profile.service_location,
                city=tech_profile.city,
                latitude=lat,
                longitude=lng,
                service_radius_km=15.0,
            )
        )
        create_notification(
            db,
            user_id=user.id,
            title="Welcome to FixLoop Technician Network",
            message="Your account has been created and is pending admin verification before appearing as verified.",
            category="account",
        )
    else:
        user = User(
            email=payload.email.lower(),
            password_hash=hash_password(payload.password),
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip(),
            role="customer",
            is_active=True,
        )
        db.add(user)
        db.flush()

        db.add(
            CustomerProfile(
                user_id=user.id,
                default_address=payload.default_address,
                city=payload.city,
            )
        )
        create_notification(
            db,
            user_id=user.id,
            title="Welcome to FixLoop",
            message="Repair Before Replace! Submit your first device request to get an AI-assisted preliminary estimate.",
            category="account",
        )

    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate customer (email), technician (email or Technician ID), or admin (Admin ID + email)."""
    identifier = (payload.identifier or payload.email or payload.admin_code or "").strip()
    if not identifier:
        raise HTTPException(status_code=400, detail="Please enter your email or ID.")

    user: User | None = None

    if payload.expected_role == "admin":
        if not payload.admin_code or not payload.email:
            raise HTTPException(status_code=400, detail="Admin ID and Email are both required.")
        user = (
            db.query(User)
            .filter(
                User.role == "admin",
                User.email == payload.email.strip().lower(),
                User.admin_code == payload.admin_code.strip().upper(),
            )
            .first()
        )
    else:
        # Look up by email first
        user = db.query(User).filter(User.email == identifier.lower()).first()
        # Allow technicians to log in using Technician ID
        if not user:
            tech = (
                db.query(TechnicianProfile)
                .filter(TechnicianProfile.technician_code == identifier.upper())
                .first()
            )
            if tech:
                user = tech.user
        # Allow admin fallback lookup by admin code if expected_role matches
        if not user and payload.expected_role in (None, "admin"):
            user = db.query(User).filter(User.admin_code == identifier.upper()).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid login credentials. Please check your details and try again.",
        )

    if payload.expected_role and user.role != payload.expected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account is registered as '{user.role}'. Please use the {user.role.title()} Login page.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is currently suspended. Contact FixLoop admin support.",
        )

    token = create_access_token(
        {"sub": str(user.id), "role": user.role},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.patch("/me", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()

    if current_user.role == "customer":
        cp = current_user.customer_profile
        if not cp:
            cp = CustomerProfile(user_id=current_user.id)
            db.add(cp)
            db.flush()
        if payload.default_address is not None:
            cp.default_address = payload.default_address
        if payload.city is not None:
            cp.city = payload.city
        if payload.state is not None:
            cp.state = payload.state
        if payload.pincode is not None:
            cp.pincode = payload.pincode
        if payload.latitude is not None:
            cp.latitude = payload.latitude
        if payload.longitude is not None:
            cp.longitude = payload.longitude

    elif current_user.role == "technician" and current_user.technician_profile:
        tp = current_user.technician_profile
        if payload.specialization is not None:
            tp.specialization = payload.specialization
        if payload.experience_years is not None:
            tp.experience_years = payload.experience_years
        if payload.service_location is not None:
            tp.service_location = payload.service_location
        if payload.city is not None:
            tp.city = payload.city
        if payload.bio is not None:
            tp.bio = payload.bio
        if payload.base_service_charge is not None:
            tp.base_service_charge = payload.base_service_charge
        if payload.is_available is not None:
            tp.is_available = payload.is_available

        if tp.location and (payload.latitude is not None or payload.longitude is not None or payload.service_location is not None):
            if payload.service_location is not None:
                tp.location.address = payload.service_location
            if payload.city is not None:
                tp.location.city = payload.city
            if payload.latitude is not None:
                tp.location.latitude = payload.latitude
            if payload.longitude is not None:
                tp.location.longitude = payload.longitude

    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    exists = db.query(User.id).filter(or_(User.email == payload.email.lower())).first() is not None
    # Always return generic message to avoid user enumeration
    return {
        "message": (
            "If an account exists with that email, a password reset instruction has been queued. "
            "(Email dispatch is disabled in local demo mode — contact admin to reset passwords.)"
        ),
        "email_dispatch_configured": False,
        "account_checked": True if exists else True,
    }
