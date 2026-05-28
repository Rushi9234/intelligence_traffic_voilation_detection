"""
FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from pathlib import Path

from app.config import get_settings
from app.middleware.auth import AuthMiddleware
from app.api import detection, violations, cameras, analytics, ocr, reports, vehicles
from app.api.settings import router as settings_router
from app.websocket.routes import router as ws_router

settings = get_settings()

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Smart Traffic AI",
    description="AI-powered traffic violation detection platform",
    version="2.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(AuthMiddleware)

# Serve processed output videos as static files
Path("outputs/videos").mkdir(parents=True, exist_ok=True)
Path("outputs/proofs").mkdir(parents=True, exist_ok=True)
app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")

for router in [
    detection.router,
    violations.router,
    cameras.router,
    analytics.router,
    ocr.router,
    reports.router,
    vehicles.router,
    settings_router,
    ws_router,
]:
    app.include_router(router)


@app.on_event("startup")
async def _load_redis_settings():
    """Restore any persisted settings overrides from Redis on startup."""
    try:
        from app.utils.redis_client import get_redis
        redis = await get_redis()
        settings = get_settings()
        speed = await redis.get("setting:speed_limit_kmh")
        conf = await redis.get("setting:confidence_threshold")
        if speed:
            settings.__dict__["speed_limit_kmh"] = float(speed)
        if conf:
            settings.__dict__["confidence_threshold"] = float(conf)
    except Exception:
        pass  # Redis unavailable — use defaults


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
