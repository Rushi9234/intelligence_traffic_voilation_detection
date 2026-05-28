from app.utils.supabase_client import get_supabase
from app.utils.schemas import CameraCreate


async def get_cameras() -> list[dict]:
    supabase = get_supabase()
    res = supabase.table("cameras").select("*").execute()
    return res.data or []


async def create_camera(c: CameraCreate) -> dict:
    supabase = get_supabase()
    res = supabase.table("cameras").insert(c.model_dump()).execute()
    return res.data[0] if res.data else {}


async def update_camera_status(camera_id: str, status: str) -> dict:
    supabase = get_supabase()
    res = supabase.table("cameras").update({"status": status}).eq("id", camera_id).execute()
    return res.data[0] if res.data else {}
