"""
Violation detection logic.
Key rules:
- Overspeed: fires when speed > limit, cooldown 60s per track_id.
- Illegal parking: fires only when speed < 2 km/h AND stationary >= 8s, cooldown 60s per track_id.
- Per-job dedup set prevents duplicate DB inserts during video upload.
- Owner lookup from vehicle_owners table (demo data).
- Fine lookup from fine_rules table.
- Proof image captured and uploaded to Supabase Storage.
"""
import re
import time
import cv2
import numpy as np
from datetime import datetime
from app.utils.schemas import DetectionResult, ViolationCreate
from app.config import get_settings
from app.repositories.violations import create_violation
from app.repositories.analytics import upsert_daily_analytics
from app.repositories.owners import get_owner_by_plate
from app.repositories.fines import get_fine_amount
from app.utils.image_utils import upload_violation_image
from app.websocket.manager import ws_manager

settings = get_settings()

# Minimum seconds between same violation type for same track_id
COOLDOWN_SECONDS = 60.0

# Seconds a vehicle must be stationary before illegal_parking fires
ILLEGAL_PARKING_STATIONARY_SECONDS = 8.0

# Per-track cooldown timestamps: {track_id: {violation_type: last_fired_time}}
VIOLATION_COOLDOWN: dict[int, dict[str, float]] = {}

# Per-track stationary start time: {track_id: first_stationary_timestamp}
STATIONARY_START_TIME: dict[int, float] = {}

# Rolling counters for daily analytics
_analytics_traffic_count = 0
_analytics_violation_count = 0
_analytics_speed_samples: list[float] = []
_analytics_last_flush = time.time()
ANALYTICS_FLUSH_INTERVAL = 60.0

# Demo plates list for DEMO_MODE fallback (cycled by track_id % len)
_DEMO_PLATES = [
    "MH12AB1234",
    "MH14CD5678",
    "MH12XY9999",
    "DL01AB1234",
    "MH04EF3456",
    "MH20GH7890",
]

# Indian plate validation regex: 2 letters + 2 digits + 1-3 letters + 4 digits
_PLATE_RE = re.compile(r"^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$")


def _normalize_plate(raw: str | None) -> str | None:
    """Uppercase, strip non-alphanumeric, validate Indian plate format."""
    if not raw:
        return None
    cleaned = re.sub(r"[^A-Z0-9]", "", raw.upper())
    if len(cleaned) < 6:
        return None
    if _PLATE_RE.match(cleaned):
        return cleaned
    return None


async def _flush_analytics():
    global _analytics_last_flush
    avg_speed = (
        sum(_analytics_speed_samples) / len(_analytics_speed_samples)
        if _analytics_speed_samples else 0.0
    )
    try:
        await upsert_daily_analytics(
            _analytics_traffic_count, _analytics_violation_count, avg_speed
        )
    except Exception:
        pass
    _analytics_last_flush = time.time()


def _draw_proof_frame(
    frame: np.ndarray, bbox, violation_type: str, plate: str | None
) -> np.ndarray:
    """Draw red bounding box + violation label + timestamp on frame copy."""
    proof = frame.copy()
    x1, y1, x2, y2 = int(bbox.x1), int(bbox.y1), int(bbox.x2), int(bbox.y2)
    cv2.rectangle(proof, (x1, y1), (x2, y2), (0, 0, 255), 3)
    label = f"VIOLATION: {violation_type.upper().replace('_', ' ')}"
    if plate:
        label += f" | {plate}"
    cv2.putText(proof, label, (x1, max(y1 - 12, 20)),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)
    ts = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    cv2.putText(proof, ts, (10, proof.shape[0] - 10),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    return proof


async def _resolve_owner(
    plate: str | None, class_name: str, track_id: int
) -> tuple[str | None, str | None, str | None, str, str | None, bool]:
    """
    Returns (vehicle_id, owner_name, owner_email, owner_phone, vehicle_type, is_demo_data).
    If DEMO_MODE=true and plate is None, assigns a demo plate by track_id.
    """
    demo_mode = getattr(settings, "demo_mode", False)
    is_demo = False
    vehicle_id = None

    # Normalize plate
    normalized = _normalize_plate(plate)

    if normalized is None and demo_mode:
        # Assign demo plate based on track_id cycling
        normalized = _DEMO_PLATES[track_id % len(_DEMO_PLATES)]
        is_demo = True

    owner_name = "Demo Owner Pending"
    owner_email = None
    owner_phone = None
    vehicle_type = class_name

    if normalized:
        owner = await get_owner_by_plate(normalized)
        if owner:
            owner_name = owner.get("owner_name", owner_name)
            owner_email = owner.get("email")
            owner_phone = owner.get("phone")
            vehicle_type = owner.get("vehicle_type", class_name)
        else:
            # Auto-register in vehicles table if not in owners
            try:
                from app.repositories.vehicles import get_vehicle_by_plate, create_vehicle
                vehicle = await get_vehicle_by_plate(normalized)
                if not vehicle:
                    vehicle = await create_vehicle(normalized, class_name)
                vehicle_id = vehicle.get("id")
            except Exception:
                pass

    return vehicle_id, normalized, owner_name, owner_email, owner_phone, vehicle_type, is_demo


async def _build_violation(
    v,
    violation_type: str,
    frame: np.ndarray,
    location: str = "Camera-01",
) -> ViolationCreate:
    """Build a ViolationCreate with owner, fine, and proof image."""
    vehicle_id, plate, owner_name, owner_email, owner_phone, vehicle_type, is_demo = \
        await _resolve_owner(v.plate_number, v.class_name, v.track_id)

    fine_amount = await get_fine_amount(violation_type)

    proof_frame = _draw_proof_frame(frame, v.bbox, violation_type, plate)
    proof_url = await upload_violation_image(proof_frame, violation_type)

    return ViolationCreate(
        vehicle_id=vehicle_id,
        violation_type=violation_type,
        speed=v.speed_kmh,
        proof_image_url=proof_url,
        image_url=proof_url,
        plate_number=plate or "Not Detected",
        location=location,
        owner_name=owner_name,
        owner_email=owner_email,
        owner_phone=owner_phone,
        vehicle_type=vehicle_type,
        fine_amount=fine_amount,
        is_demo_data=is_demo,
    )


async def evaluate_violations(
    result: DetectionResult,
    frame: np.ndarray,
    location: str = "Camera-01",
    # Per-job dedup set: pass a set() from the caller (video upload) to prevent
    # duplicate violations for the same track+type within a single processing job.
    job_dedup: set | None = None,
) -> list[ViolationCreate]:
    global _analytics_traffic_count, _analytics_violation_count
    global _analytics_speed_samples, _analytics_last_flush

    violations = []
    now = time.time()

    _analytics_traffic_count += result.total_count
    for v in result.vehicles:
        if v.speed_kmh:
            _analytics_speed_samples.append(v.speed_kmh)
            if len(_analytics_speed_samples) > 1000:
                _analytics_speed_samples = _analytics_speed_samples[-500:]

    for v in result.vehicles:
        tid = v.track_id
        cooldowns = VIOLATION_COOLDOWN.setdefault(tid, {})

        # ── 1. Overspeed ──────────────────────────────────────
        if v.speed_kmh and v.speed_kmh > settings.speed_limit_kmh:
            dedup_key = (tid, "overspeed")
            already_in_job = job_dedup is not None and dedup_key in job_dedup
            cooldown_ok = now - cooldowns.get("overspeed", 0) > COOLDOWN_SECONDS

            if cooldown_ok and not already_in_job:
                cooldowns["overspeed"] = now
                if job_dedup is not None:
                    job_dedup.add(dedup_key)

                violation = await _build_violation(v, "overspeed", frame, location)
                saved = await create_violation(violation)
                violations.append(violation)
                _analytics_violation_count += 1
                await ws_manager.broadcast({
                    "type": "violation",
                    "data": {
                        "violation_type": "overspeed",
                        "speed": v.speed_kmh,
                        "plate": violation.plate_number,
                        "owner_name": violation.owner_name,
                        "fine_amount": violation.fine_amount,
                        "vehicle_type": violation.vehicle_type,
                        "location": location,
                        "timestamp": datetime.utcnow().isoformat(),
                        "proof_image_url": violation.proof_image_url,
                        "id": saved.get("id") if saved else None,
                        "is_demo_data": violation.is_demo_data,
                    }
                })

        # ── 2. Illegal Parking ────────────────────────────────
        # Only fires if: speed < 2 km/h AND stationary >= 8 seconds AND cooldown passed
        if v.speed_kmh is not None and v.speed_kmh < 2.0:
            stationary_since = STATIONARY_START_TIME.setdefault(tid, now)
            stationary_duration = now - stationary_since

            if stationary_duration >= ILLEGAL_PARKING_STATIONARY_SECONDS:
                dedup_key = (tid, "illegal_parking")
                already_in_job = job_dedup is not None and dedup_key in job_dedup
                cooldown_ok = now - cooldowns.get("illegal_parking", 0) > COOLDOWN_SECONDS

                if cooldown_ok and not already_in_job:
                    cooldowns["illegal_parking"] = now
                    if job_dedup is not None:
                        job_dedup.add(dedup_key)

                    violation = await _build_violation(v, "illegal_parking", frame, location)
                    saved = await create_violation(violation)
                    violations.append(violation)
                    _analytics_violation_count += 1
                    await ws_manager.broadcast({
                        "type": "violation",
                        "data": {
                            "violation_type": "illegal_parking",
                            "speed": v.speed_kmh,
                            "plate": violation.plate_number,
                            "owner_name": violation.owner_name,
                            "fine_amount": violation.fine_amount,
                            "vehicle_type": violation.vehicle_type,
                            "location": location,
                            "timestamp": datetime.utcnow().isoformat(),
                            "proof_image_url": violation.proof_image_url,
                            "id": saved.get("id") if saved else None,
                            "is_demo_data": violation.is_demo_data,
                        }
                    })
        else:
            # Vehicle is moving — reset stationary timer
            STATIONARY_START_TIME.pop(tid, None)

    if now - _analytics_last_flush >= ANALYTICS_FLUSH_INTERVAL:
        await _flush_analytics()

    return violations
