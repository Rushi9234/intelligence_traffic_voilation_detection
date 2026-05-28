"""
Violation detection logic — evaluates each detection result and fires violations.
Includes: owner lookup, fine rules, proof image capture, analytics flush.
"""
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

VIOLATION_COOLDOWN: dict[int, dict[str, float]] = {}
COOLDOWN_SECONDS = 30.0
STATIONARY_START_TIME: dict[int, float] = {}

# Rolling counters for daily analytics
_analytics_traffic_count = 0
_analytics_violation_count = 0
_analytics_speed_samples: list[float] = []
_analytics_last_flush = time.time()
ANALYTICS_FLUSH_INTERVAL = 60.0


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


def _draw_proof_frame(frame: np.ndarray, bbox, violation_type: str, plate: str | None) -> np.ndarray:
    """Draw bounding box + violation label on a copy of the frame for proof image."""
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


async def _build_violation(
    v, violation_type: str, frame: np.ndarray, location: str = "Camera-01"
) -> ViolationCreate:
    """Shared helper: lookup owner, fine, upload proof image, build ViolationCreate."""
    # 1. Owner lookup
    owner_name, owner_email, owner_phone, vehicle_type = (
        "Unknown / Not Registered", None, None, v.class_name
    )
    vehicle_id = None
    if v.plate_number:
        owner = await get_owner_by_plate(v.plate_number)
        if owner:
            owner_name = owner.get("owner_name", owner_name)
            owner_email = owner.get("email")
            owner_phone = owner.get("phone")
            vehicle_type = owner.get("vehicle_type", v.class_name)
        else:
            # Auto-register in vehicles table
            from app.repositories.vehicles import get_vehicle_by_plate, create_vehicle
            vehicle = await get_vehicle_by_plate(v.plate_number)
            if not vehicle:
                vehicle = await create_vehicle(v.plate_number, v.class_name)
            vehicle_id = vehicle.get("id")

    # 2. Fine lookup
    fine_amount = await get_fine_amount(violation_type)

    # 3. Proof image — annotated frame
    proof_frame = _draw_proof_frame(frame, v.bbox, violation_type, v.plate_number)
    proof_url = await upload_violation_image(proof_frame, violation_type)

    return ViolationCreate(
        vehicle_id=vehicle_id,
        violation_type=violation_type,
        speed=v.speed_kmh,
        proof_image_url=proof_url,
        image_url=proof_url,
        plate_number=v.plate_number,
        location=location,
        owner_name=owner_name,
        owner_email=owner_email,
        owner_phone=owner_phone,
        vehicle_type=vehicle_type,
        fine_amount=fine_amount,
    )


async def evaluate_violations(
    result: DetectionResult, frame: np.ndarray, location: str = "Camera-01"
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

        # ── 1. Overspeed ──
        if v.speed_kmh and v.speed_kmh > settings.speed_limit_kmh:
            if now - cooldowns.get("overspeed", 0) > COOLDOWN_SECONDS:
                cooldowns["overspeed"] = now
                violation = await _build_violation(v, "overspeed", frame, location)
                saved = await create_violation(violation)
                violations.append(violation)
                _analytics_violation_count += 1
                await ws_manager.broadcast({
                    "type": "violation",
                    "data": {
                        "violation_type": "overspeed",
                        "speed": v.speed_kmh,
                        "plate": v.plate_number,
                        "owner_name": violation.owner_name,
                        "fine_amount": violation.fine_amount,
                        "vehicle_type": violation.vehicle_type,
                        "location": location,
                        "timestamp": datetime.utcnow().isoformat(),
                        "proof_image_url": violation.proof_image_url,
                        "id": saved.get("id") if saved else None,
                    }
                })

        # ── 2. Illegal Parking ──
        if v.speed_kmh is not None and v.speed_kmh < 2.0:
            stationary_since = STATIONARY_START_TIME.setdefault(tid, now)
            if now - stationary_since > 5.0:
                if now - cooldowns.get("illegal_parking", 0) > COOLDOWN_SECONDS:
                    cooldowns["illegal_parking"] = now
                    violation = await _build_violation(v, "illegal_parking", frame, location)
                    saved = await create_violation(violation)
                    violations.append(violation)
                    _analytics_violation_count += 1
                    await ws_manager.broadcast({
                        "type": "violation",
                        "data": {
                            "violation_type": "illegal_parking",
                            "speed": v.speed_kmh,
                            "plate": v.plate_number,
                            "owner_name": violation.owner_name,
                            "fine_amount": violation.fine_amount,
                            "vehicle_type": violation.vehicle_type,
                            "location": location,
                            "timestamp": datetime.utcnow().isoformat(),
                            "proof_image_url": violation.proof_image_url,
                            "id": saved.get("id") if saved else None,
                        }
                    })
        else:
            STATIONARY_START_TIME.pop(tid, None)

    if now - _analytics_last_flush >= ANALYTICS_FLUSH_INTERVAL:
        await _flush_analytics()

    return violations
