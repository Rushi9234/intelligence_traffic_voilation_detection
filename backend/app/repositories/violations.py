"""
Violations repository — CRUD against Supabase PostgreSQL.
"""
from app.utils.supabase_client import get_supabase
from app.utils.schemas import ViolationCreate


async def create_violation(v: ViolationCreate) -> dict:
    supabase = get_supabase()
    data = v.model_dump(exclude_none=True)
    res = supabase.table("violations").insert(data).execute()
    return res.data[0] if res.data else {}


async def get_violations(limit: int = 50, offset: int = 0) -> list[dict]:
    supabase = get_supabase()
    res = (
        supabase.table("violations")
        .select("*")
        .order("timestamp", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return res.data or []


async def get_violation_by_id(vid: str) -> dict | None:
    supabase = get_supabase()
    res = supabase.table("violations").select("*").eq("id", vid).single().execute()
    return res.data


async def update_violation_status(vid: str, status: str) -> dict:
    supabase = get_supabase()
    res = supabase.table("violations").update({"status": status}).eq("id", vid).execute()
    return res.data[0] if res.data else {}
