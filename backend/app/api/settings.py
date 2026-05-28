"""
Settings API — allows frontend to read and update runtime AI configuration.
Changes are applied in-memory immediately and persisted to Redis for restarts.
"""
from fastapi import APIRouter
from pydantic import BaseModel
from app.config import get_settings
from app.utils.redis_client import get_redis

router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsUpdate(BaseModel):
    speed_limit_kmh: float | None = None
    confidence_threshold: float | None = None
    email_alerts: bool | None = None


@router.get("")
async def get_current_settings():
    redis = await get_redis()
    settings = get_settings()
    # Read overrides from Redis if present
    speed_limit = await redis.get("setting:speed_limit_kmh")
    confidence = await redis.get("setting:confidence_threshold")
    email_alerts = await redis.get("setting:email_alerts")
    return {
        "speed_limit_kmh": float(speed_limit) if speed_limit else settings.speed_limit_kmh,
        "confidence_threshold": float(confidence) if confidence else settings.confidence_threshold,
        "email_alerts": (email_alerts == "true") if email_alerts else True,
    }


@router.patch("")
async def update_settings(body: SettingsUpdate):
    redis = await get_redis()
    settings = get_settings()

    if body.speed_limit_kmh is not None:
        await redis.set("setting:speed_limit_kmh", body.speed_limit_kmh)
        # Apply immediately to running engine
        settings.__dict__["speed_limit_kmh"] = body.speed_limit_kmh

    if body.confidence_threshold is not None:
        await redis.set("setting:confidence_threshold", body.confidence_threshold)
        settings.__dict__["confidence_threshold"] = body.confidence_threshold

    if body.email_alerts is not None:
        await redis.set("setting:email_alerts", "true" if body.email_alerts else "false")

    return {"status": "updated"}
