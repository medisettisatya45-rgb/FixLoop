import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.config import get_settings

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


async def save_device_image(upload: UploadFile) -> tuple[str, str, str, int]:
    """Validate and store a JPG/PNG/WEBP image safely.

    Returns: (original_name, public_url, mime_type, size_bytes)
    """
    settings = get_settings()
    content_type = (upload.content_type or "").lower()
    original_name = Path(upload.filename or "device.jpg").name
    ext = Path(original_name).suffix.lower()

    if content_type not in ALLOWED_MIME_TYPES and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload JPG, PNG, or WEBP images only.",
        )

    safe_ext = ALLOWED_MIME_TYPES.get(content_type, ext if ext in ALLOWED_EXTENSIONS else ".jpg")
    mime_type = content_type if content_type in ALLOWED_MIME_TYPES else f"image/{safe_ext.lstrip('.').replace('jpg', 'jpeg')}"

    data = await upload.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    unique_name = f"{uuid.uuid4().hex}{safe_ext}"
    dest = settings.upload_path / unique_name
    dest.write_bytes(data)

    return original_name, f"/uploads/{unique_name}", mime_type, len(data)
