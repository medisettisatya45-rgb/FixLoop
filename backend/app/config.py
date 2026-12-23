from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "FixLoop API"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "fixloop-dev-secret-change-in-production-9f8e7d6c5b4a3210"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    ALGORITHM: str = "HS256"

    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Defaults to PostgreSQL; override with sqlite:///./fixloop.db if PostgreSQL is unavailable locally
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/fixloop"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 8

    # AI Diagnosis integration configuration
    AI_MODEL_PROVIDER: str = "demo_heuristic"
    AI_MODEL_ENDPOINT: str = ""
    AI_MODEL_API_KEY: str = ""
    AI_MODEL_NAME: str = ""

    # Razorpay configuration
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Google Maps
    GOOGLE_MAPS_API_KEY: str = ""

    AUTO_SEED: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def is_razorpay_live_configured(self) -> bool:
        return bool(self.RAZORPAY_KEY_ID.strip() and self.RAZORPAY_KEY_SECRET.strip())

    @property
    def is_ml_model_configured(self) -> bool:
        return self.AI_MODEL_PROVIDER != "demo_heuristic" and bool(self.AI_MODEL_ENDPOINT.strip() or self.AI_MODEL_API_KEY.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
