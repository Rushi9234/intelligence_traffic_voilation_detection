"""
Fine rules repository — get fine amount by violation type.
"""
from app.utils.supabase_client import get_supabase
from typing import Optional

# In-memory cache so we don't hit DB on every violation
_cache: dict[str, float] = {}


async def get_fine_amount(violation_type: str) -> float:
    global _cache
    if violation_type in _cache:
        return _cache[violation_type]
    supabase = get_supabase()
    res = (
        supabase.table("fine_rules")
        .select("fine_amount")
        .eq("violation_type", violation_type)
        .limit(1)
        .execute()
    )
    amount = float(res.data[0]["fine_amount"]) if res.data else 500.0
    _cache[violation_type] = amount
    return amount


async def get_all_fine_rules() -> list[dict]:
    supabase = get_supabase()
    res = supabase.table("fine_rules").select("*").execute()
    return res.data or []
