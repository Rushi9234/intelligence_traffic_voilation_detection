"""
Vehicle owners repository — lookup owner details by plate number.
"""
import re
from app.utils.supabase_client import get_supabase
from typing import Optional


def _normalize_plate(plate: str) -> str:
    """Uppercase and strip spaces/hyphens for consistent matching."""
    return re.sub(r"[\s\-]", "", plate.upper().strip())


async def get_owner_by_plate(plate_number: str) -> Optional[dict]:
    supabase = get_supabase()
    normalized = _normalize_plate(plate_number)
    res = (
        supabase.table("vehicle_owners")
        .select("*")
        .eq("plate_number", normalized)
        .limit(1)
        .execute()
    )
    return res.data[0] if res.data else None


async def get_all_owners() -> list[dict]:
    supabase = get_supabase()
    res = supabase.table("vehicle_owners").select("*").order("created_at", desc=True).execute()
    return res.data or []
