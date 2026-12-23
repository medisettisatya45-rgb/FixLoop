"""Razorpay payment integration with server-side order creation and HMAC-SHA256 verification.

SECURITY:
- Never accept, log, or store card numbers, CVV, expiry, or UPI PINs.
- Always compute order amounts server-side from database repair records.
- Always verify Razorpay signature using HMAC-SHA256 and constant-time comparison.
- When Razorpay keys are not configured in .env, an explicit Demo Razorpay mode runs
  using the exact same server-side order creation & HMAC-SHA256 verification flow.
"""

import hashlib
import hmac
import uuid

from app.config import get_settings

DEMO_SIGNING_SALT = "fixloop_demo_razorpay_hmac_key_dev_only"


def create_payment_order(amount_inr: float, receipt: str) -> dict:
    settings = get_settings()
    amount_paise = int(round(amount_inr * 100))

    if settings.is_razorpay_live_configured:
        import razorpay  # type: ignore

        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "payment_capture": 1,
            }
        )
        return {
            "order_id": order["id"],
            "amount_paise": order["amount"],
            "currency": order["currency"],
            "key_id": settings.RAZORPAY_KEY_ID,
            "mode": "razorpay",
        }

    # Explicit local demo mode mirroring Razorpay's order contract
    order_id = f"order_demo_{uuid.uuid4().hex[:14]}"
    return {
        "order_id": order_id,
        "amount_paise": amount_paise,
        "currency": "INR",
        "key_id": "rzp_test_demo_mode",
        "mode": "demo_razorpay",
    }


def _secret_for_mode(mode: str) -> str:
    settings = get_settings()
    if mode == "razorpay" and settings.is_razorpay_live_configured:
        return settings.RAZORPAY_KEY_SECRET
    return DEMO_SIGNING_SALT


def compute_signature(order_id: str, payment_id: str, mode: str) -> str:
    message = f"{order_id}|{payment_id}".encode("utf-8")
    secret = _secret_for_mode(mode).encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def verify_payment_signature(order_id: str, payment_id: str, signature: str, mode: str) -> bool:
    expected = compute_signature(order_id, payment_id, mode)
    return hmac.compare_digest(expected, signature)


def generate_demo_payment_proof(order_id: str) -> tuple[str, str]:
    """Generate a demo payment_id and valid HMAC-SHA256 signature for local testing only."""
    payment_id = f"pay_demo_{uuid.uuid4().hex[:14]}"
    signature = compute_signature(order_id, payment_id, mode="demo_razorpay")
    return payment_id, signature
