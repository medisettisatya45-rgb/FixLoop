from sqlalchemy.orm import Session

from app.models.entities import Notification


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    category: str = "general",
    related_repair_id: int | None = None,
    channel: str = "in_app",
) -> Notification:
    """Create an in-app notification.

    Architecture note: extend this function to dispatch email (SMTP/SES/Resend)
    or WhatsApp notifications (Twilio/Meta Cloud API) asynchronously via a queue
    without changing any router call sites.
    """
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        category=category,
        channel=channel,
        related_repair_id=related_repair_id,
        is_read=False,
    )
    db.add(notification)
    return notification
