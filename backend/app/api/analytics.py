from fastapi import APIRouter, Query
from app.repositories.analytics import get_analytics

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("")
async def analytics(days: int = Query(7, le=90)):
    return await get_analytics(days)
