from fastapi import APIRouter, Query, HTTPException
from app.repositories.violations import get_violations, create_violation, get_violation_by_id, update_violation_status
from app.utils.schemas import ViolationCreate, ViolationResponse
from app.services.notice_service import send_violation_notice

router = APIRouter(prefix="/api/violations", tags=["violations"])


@router.get("")
async def list_violations(limit: int = Query(50, le=200), offset: int = 0):
    return await get_violations(limit, offset)


@router.post("")
async def add_violation(v: ViolationCreate):
    return await create_violation(v)


@router.get("/{vid}")
async def get_violation(vid: str):
    v = await get_violation_by_id(vid)
    if not v:
        raise HTTPException(404, "Violation not found")
    return v


@router.patch("/{vid}/status")
async def patch_violation_status(vid: str, status: str):
    valid = {"pending", "reviewed", "resolved", "dismissed", "paid", "sent"}
    if status not in valid:
        raise HTTPException(400, f"status must be one of {valid}")
    return await update_violation_status(vid, status)


@router.post("/{vid}/send-notice")
async def send_notice(vid: str):
    violation = await get_violation_by_id(vid)
    if not violation:
        raise HTTPException(404, "Violation not found")
    try:
        send_violation_notice(violation)
        # Mark as sent
        await update_violation_status(vid, "sent")
        from app.utils.supabase_client import get_supabase
        get_supabase().table("violations").update({"notification_sent": True}).eq("id", vid).execute()
        return {"status": "sent", "email": violation.get("owner_email")}
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, f"Failed to send email: {str(e)}")
