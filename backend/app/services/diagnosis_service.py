"""AI-assisted preliminary fault diagnosis service.

HONESTY & INTEGRATION ARCHITECTURE:
- When AI_MODEL_PROVIDER == "demo_heuristic" (default), NO real ML model is invoked.
  Instead, a transparent rule-based + basic image-metadata analyzer runs in Demo Mode.
  confidence_score is explicitly returned as None so fake confidence values are never displayed.
- To connect a real ML / Vision model (PyTorch, FastAPI microservice, HuggingFace, or OpenAI Vision),
  set AI_MODEL_PROVIDER, AI_MODEL_ENDPOINT, AI_MODEL_API_KEY, and AI_MODEL_NAME in backend/.env.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx

from app.config import get_settings

DIAGNOSIS_DISCLAIMER = (
    "Preliminary AI assessment. A technician must confirm the actual fault and final repair price."
)


@dataclass
class DiagnosisOutput:
    detected_issue: str
    possible_categories: list[str]
    explanation: str
    estimated_cost_min: float
    estimated_cost_max: float
    recommended_steps: list[str]
    diagnosis_note: str
    confidence_score: float | None
    analysis_mode: str
    is_ml_model_connected: bool
    model_name: str | None


FAULT_PATTERNS: list[dict[str, Any]] = [
    {
        "keywords": ["crack", "broken screen", "shatter", "display", "flicker", "black screen", "lines", "dead pixel", "touch not working", "lcd", "oled"],
        "label": "Possible Display / Screen Assembly Problem",
        "categories": ["Display Panel", "Digitizer / Touch Sensor", "Display Flex Cable"],
        "explanation": (
            "The description indicates potential damage or failure in the display subsystem "
            "(cracked glass, LCD/OLED panel fault, backlight defect, or loose display flex cable)."
        ),
        "costs": {
            "Smartphones": (1800, 6500),
            "Laptops": (2500, 8500),
            "Tablets": (2200, 7000),
            "Desktop Computers": (2800, 9500),
            "Accessories": (600, 2000),
            "Other Electronics": (1200, 5000),
        },
        "steps": [
            "Back up important data if the screen still responds intermittently.",
            "Avoid pressing firmly on cracked glass to prevent further panel leakage.",
            "Book a verified technician to inspect the display cable before replacing the full panel.",
        ],
    },
    {
        "keywords": ["battery", "drain", "swell", "bulge", "shut down", "backup", "percentage", "not charging", "charge slow"],
        "label": "Possible Battery or Charging Circuit Issue",
        "categories": ["Battery Pack", "Charging Port / IC", "Power Adapter"],
        "explanation": (
            "Symptoms suggest degraded battery capacity, swollen lithium cells, or resistance/damage "
            "in the charging port or power management IC."
        ),
        "costs": {
            "Smartphones": (900, 2800),
            "Laptops": (1800, 4800),
            "Tablets": (1400, 3800),
            "Desktop Computers": (1200, 3500),
            "Accessories": (400, 1500),
            "Other Electronics": (700, 2500),
        },
        "steps": [
            "Stop using the device immediately if you notice swelling, heat, or unusual odor.",
            "Test with a certified original charger and cable to rule out accessory failure.",
            "Schedule a battery health & charging port voltage check with a technician.",
        ],
    },
    {
        "keywords": ["water", "liquid", "spill", "rain", "wet", "tea", "coffee", "moisture"],
        "label": "Possible Liquid Damage / Internal Corrosion",
        "categories": ["Motherboard / PCB", "Short Circuit Protection", "Connectors"],
        "explanation": (
            "Liquid exposure can cause micro-corrosion and short circuits on internal PCB traces, "
            "battery terminals, and display or keyboard connectors."
        ),
        "costs": {
            "Smartphones": (1500, 5500),
            "Laptops": (2200, 9000),
            "Tablets": (1800, 6000),
            "Desktop Computers": (1800, 7500),
            "Accessories": (500, 2000),
            "Other Electronics": (1200, 5000),
        },
        "steps": [
            "Power off the device immediately and do not plug it into a charger.",
            "Remove external accessories, SIM tray, or detachable battery if applicable.",
            "Do not use a hairdryer; request urgent ultrasonic cleaning and board inspection.",
        ],
    },
    {
        "keywords": ["keyboard", "key stuck", "trackpad", "touchpad", "button", "power button", "volume button"],
        "label": "Possible Input Module (Keyboard / Trackpad / Button) Fault",
        "categories": ["Keyboard Module", "Trackpad / Flex Cable", "Physical Switches"],
        "explanation": (
            "Unresponsive or double-registering keys, buttons, or trackpads commonly stem from "
            "debris, worn dome switches, or a damaged ribbon cable."
        ),
        "costs": {
            "Smartphones": (600, 1800),
            "Laptops": (1200, 4200),
            "Tablets": (1000, 3200),
            "Desktop Computers": (500, 2200),
            "Accessories": (350, 1200),
            "Other Electronics": (600, 2400),
        },
        "steps": [
            "Connect an external USB/Bluetooth keyboard or mouse temporarily to continue work.",
            "Check if the issue happens inside BIOS/recovery mode to distinguish hardware vs software.",
            "Have a technician inspect ribbon seating and replace only the affected module if needed.",
        ],
    },
    {
        "keywords": ["overheat", "fan", "noise", "thermal", "loud", "hot", "shutdown while gaming", "dust"],
        "label": "Possible Cooling / Thermal Management Fault",
        "categories": ["Cooling Fan", "Thermal Paste / Heatsink", "Airflow Vents"],
        "explanation": (
            "Excess heat or loud fan noise typically points to clogged dust vents, dried thermal "
            "compound, or a failing cooling fan bearing."
        ),
        "costs": {
            "Smartphones": (700, 1800),
            "Laptops": (900, 2600),
            "Tablets": (800, 2000),
            "Desktop Computers": (800, 3000),
            "Accessories": (350, 1000),
            "Other Electronics": (700, 2400),
        },
        "steps": [
            "Keep vents unobstructed and place the device on a flat, hard surface.",
            "Avoid intensive workloads until internal cleaning and thermal repasting are completed.",
            "Book a preventive internal servicing & thermal diagnostics check.",
        ],
    },
    {
        "keywords": ["speaker", "audio", "sound", "mic", "microphone", "muffled", "no sound", "headphone"],
        "label": "Possible Audio / Speaker / Microphone Fault",
        "categories": ["Speaker Module", "Microphone", "Audio Jack / IC"],
        "explanation": (
            "Distorted or missing audio is often caused by dust-blocked meshes, loose internal "
            "speaker modules, or an audio jack/codec IC fault."
        ),
        "costs": {
            "Smartphones": (700, 2400),
            "Laptops": (1000, 3200),
            "Tablets": (900, 2800),
            "Desktop Computers": (600, 2200),
            "Accessories": (400, 1600),
            "Other Electronics": (600, 2500),
        },
        "steps": [
            "Verify the fault persists after testing with wired or Bluetooth headphones.",
            "Check OS sound output settings and disable temporary mute/do-not-disturb modes.",
            "Have a technician inspect the speaker grille and audio connector assembly.",
        ],
    },
    {
        "keywords": ["slow", "freeze", "boot", "bios", "blue screen", "hang", "ssd", "hard disk", "storage", "no power", "dead", "won't turn on", "not turning on"],
        "label": "Possible Power / Storage / Motherboard Issue",
        "categories": ["Power Supply / Motherboard", "Storage Drive (SSD/HDD)", "RAM / Firmware"],
        "explanation": (
            "Failure to power on, boot loops, or severe slowdowns can result from failing storage "
            "drives, RAM contact issues, corrupted firmware, or a motherboard power rail fault."
        ),
        "costs": {
            "Smartphones": (1200, 4500),
            "Laptops": (1500, 6500),
            "Tablets": (1400, 4500),
            "Desktop Computers": (1200, 6000),
            "Accessories": (500, 1800),
            "Other Electronics": (900, 4200),
        },
        "steps": [
            "Attempt a safe forced restart and disconnect all external peripherals.",
            "Avoid repeated hard resets if a storage drive may be clicking or failing.",
            "Book a diagnostic bench inspection to isolate motherboard vs storage failure.",
        ],
    },
    {
        "keywords": ["hinge", "body", "casing", "frame", "bent", "camera", "lens", "port", "usb", "hdmi"],
        "label": "Possible Mechanical / Connector / Housing Damage",
        "categories": ["Chassis / Hinge Assembly", "I/O Ports", "Camera Module"],
        "explanation": (
            "Mechanical wear or physical impact can damage hinges, outer housing frames, "
            "camera lenses, or soldered USB/HDMI ports."
        ),
        "costs": {
            "Smartphones": (1000, 3800),
            "Laptops": (1400, 4500),
            "Tablets": (1200, 4000),
            "Desktop Computers": (800, 2800),
            "Accessories": (400, 1500),
            "Other Electronics": (800, 3200),
        },
        "steps": [
            "Open and close hinges slowly from the center bezel to avoid cracking the LCD.",
            "Avoid forcing bent plugs into loose USB/HDMI ports.",
            "Request a technician inspection for part-level mechanical or port repair.",
        ],
    },
]

DEFAULT_COSTS = {
    "Smartphones": (900, 3500),
    "Laptops": (1500, 3500),
    "Tablets": (1200, 4000),
    "Desktop Computers": (1000, 4200),
    "Accessories": (400, 1500),
    "Other Electronics": (800, 3500),
}


def _inspect_image_metadata(image_path: Path | None) -> str | None:
    if not image_path or not image_path.exists():
        return None
    try:
        from PIL import Image

        with Image.open(image_path) as img:
            width, height = img.size
            fmt = img.format or "IMAGE"
            return f"Image received and verified ({fmt}, {width}×{height} px)."
    except Exception:
        return "Image uploaded and attached for technician inspection."


def _run_demo_heuristic(
    device_category: str,
    device_brand: str | None,
    device_model: str | None,
    problem_description: str,
    image_path: Path | None,
) -> DiagnosisOutput:
    text = f"{problem_description} {device_brand or ''} {device_model or ''}".lower()

    best_pattern = None
    best_hits = 0
    for pattern in FAULT_PATTERNS:
        hits = sum(1 for kw in pattern["keywords"] if kw in text)
        if hits > best_hits:
            best_hits = hits
            best_pattern = pattern

    image_info = _inspect_image_metadata(image_path)

    if best_pattern:
        cost_min, cost_max = best_pattern["costs"].get(
            device_category, DEFAULT_COSTS.get(device_category, (1000, 3500))
        )
        explanation = best_pattern["explanation"]
        if image_info:
            explanation = f"{explanation} {image_info} Because this environment runs in transparent Demo Mode without a connected computer-vision ML model, visual damage classification is NOT claimed."
        else:
            explanation = f"{explanation} Note: No image was attached; this estimate relies on symptom description only."

        return DiagnosisOutput(
            detected_issue=best_pattern["label"],
            possible_categories=best_pattern["categories"],
            explanation=explanation,
            estimated_cost_min=float(cost_min),
            estimated_cost_max=float(cost_max),
            recommended_steps=best_pattern["steps"],
            diagnosis_note=DIAGNOSIS_DISCLAIMER,
            confidence_score=None,  # Explicitly None: do not fabricate ML confidence scores
            analysis_mode="demo_heuristic",
            is_ml_model_connected=False,
            model_name=None,
        )

    cost_min, cost_max = DEFAULT_COSTS.get(device_category, (1000, 3500))
    explanation = (
        "Based on the submitted details, a general hardware and diagnostic inspection is recommended "
        "to pinpoint the exact fault component."
    )
    if image_info:
        explanation = (
            f"{explanation} {image_info} No live ML vision model is connected in this environment, "
            "so the uploaded photo has been attached for a certified technician to inspect directly."
        )

    return DiagnosisOutput(
        detected_issue=f"General {device_category} Hardware Inspection Recommended",
        possible_categories=["Hardware Diagnostics", "Internal Connections", "Power / Board Check"],
        explanation=explanation,
        estimated_cost_min=float(cost_min),
        estimated_cost_max=float(cost_max),
        recommended_steps=[
            "Back up accessible data prior to handing over the device.",
            "Include clear photos of any visible physical wear, error screens, or port damage.",
            "Book a nearby FixLoop technician for an accurate physical fault confirmation.",
        ],
        diagnosis_note=DIAGNOSIS_DISCLAIMER,
        confidence_score=None,
        analysis_mode="demo_heuristic",
        is_ml_model_connected=False,
        model_name=None,
    )


async def _run_custom_http_model(
    device_category: str,
    device_brand: str | None,
    device_model: str | None,
    problem_description: str,
    image_path: Path | None,
) -> DiagnosisOutput:
    """Adapter for an external ML inference microservice returning structured JSON."""
    settings = get_settings()
    payload = {
        "device_category": device_category,
        "device_brand": device_brand,
        "device_model": device_model,
        "problem_description": problem_description,
    }
    headers = {}
    if settings.AI_MODEL_API_KEY:
        headers["Authorization"] = f"Bearer {settings.AI_MODEL_API_KEY}"

    async with httpx.AsyncClient(timeout=20.0) as client:
        if image_path and image_path.exists():
            with image_path.open("rb") as fh:
                response = await client.post(
                    settings.AI_MODEL_ENDPOINT,
                    data=payload,
                    files={"image": (image_path.name, fh, "application/octet-stream")},
                    headers=headers,
                )
        else:
            response = await client.post(settings.AI_MODEL_ENDPOINT, json=payload, headers=headers)
        response.raise_for_status()
        data = response.json()

    return DiagnosisOutput(
        detected_issue=data["detected_issue"],
        possible_categories=list(data.get("possible_categories", ["Hardware Diagnostics"])),
        explanation=data["explanation"],
        estimated_cost_min=float(data.get("estimated_cost_min", 1000)),
        estimated_cost_max=float(data.get("estimated_cost_max", 3500)),
        recommended_steps=list(data.get("recommended_steps", [])),
        diagnosis_note=DIAGNOSIS_DISCLAIMER,
        confidence_score=float(data["confidence_score"]) if data.get("confidence_score") is not None else None,
        analysis_mode="ml_model",
        is_ml_model_connected=True,
        model_name=data.get("model_name") or settings.AI_MODEL_NAME or "External ML Service",
    )


async def analyze_device_problem(
    device_category: str,
    device_brand: str | None,
    device_model: str | None,
    problem_description: str,
    image_path: Path | None = None,
) -> DiagnosisOutput:
    settings = get_settings()

    if settings.AI_MODEL_PROVIDER == "custom_http" and settings.AI_MODEL_ENDPOINT.strip():
        return await _run_custom_http_model(
            device_category=device_category,
            device_brand=device_brand,
            device_model=device_model,
            problem_description=problem_description,
            image_path=image_path,
        )

    # Honest default: transparent rule-based + metadata demo mode (no fabricated ML claims)
    return _run_demo_heuristic(
        device_category=device_category,
        device_brand=device_brand,
        device_model=device_model,
        problem_description=problem_description,
        image_path=image_path,
    )
