from app.utils.supabase_client import get_supabase
from datetime import date


async def get_analytics(days: int = 7) -> list[dict]:
    supabase = get_supabase()
    res = (
        supabase.table("analytics")
        .select("*")
        .order("created_at", desc=True)
        .limit(days)
        .execute()
    )
    return res.data or []


async def upsert_daily_analytics(traffic_count: int, violation_count: int, avg_speed: float) -> dict:
    """Upsert today's analytics row — called by the violation engine periodically."""
    supabase = get_supabase()
    today = date.today().isoformat()
    # Check if today's row exists
    existing = (
        supabase.table("analytics")
        .select("id, traffic_count, violation_count")
        .gte("created_at", today)
        .limit(1)
        .execute()
    )
    if existing.data:
        row_id = existing.data[0]["id"]
        res = (
            supabase.table("analytics")
            .update({"traffic_count": traffic_count, "violation_count": violation_count, "avg_speed": round(avg_speed, 2)})
            .eq("id", row_id)
            .execute()
        )
    else:
        res = supabase.table("analytics").insert({
            "traffic_count": traffic_count,
            "violation_count": violation_count,
            "avg_speed": round(avg_speed, 2),
        }).execute()
    return res.data[0] if res.data else {}
