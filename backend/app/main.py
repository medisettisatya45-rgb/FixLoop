from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    admin,
    auth,
    bookings,
    contact,
    diagnosis,
    notifications,
    payments,
    repairs,
    reviews,
    technicians,
)
from app.seed import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure database tables exist and upload folder is ready
    Base.metadata.create_all(bind=engine)
    _ = settings.upload_path
    if settings.AUTO_SEED:
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title="FixLoop – Smart Repair and Reuse Platform API",
    description=(
        "REST API powering FixLoop: authentication, RBAC, repair requests, AI-assisted "
        "preliminary fault diagnosis (with honest demo mode), nearby technician discovery, "
        "bookings, Razorpay payments, reviews, notifications, and admin management."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded device images safely
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

# Mount API routers
app.include_router(auth.router)
app.include_router(repairs.router)
app.include_router(diagnosis.router)
app.include_router(technicians.router)
app.include_router(bookings.router)
app.include_router(payments.router)
app.include_router(reviews.router)
app.include_router(notifications.router)
app.include_router(contact.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "database_dialect": engine.dialect.name,
        "ai_diagnosis_mode": "ml_model" if settings.is_ml_model_configured else "demo_heuristic",
        "razorpay_mode": "razorpay" if settings.is_razorpay_live_configured else "demo_razorpay",
    }
