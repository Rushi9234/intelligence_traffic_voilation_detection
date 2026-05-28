from fastapi import APIRouter
from app.repositories.cameras import get_cameras, create_camera, update_camera_status
from app.utils.schemas import CameraCreate

router = APIRouter(prefix="/api/cameras", tags=["cameras"])


@router.get("")
async def list_cameras():
    return await get_cameras()


@router.post("")
async def add_camera(c: CameraCreate):
    return await create_camera(c)


@router.patch("/{camera_id}/status")
async def set_status(camera_id: str, status: str):
    return await update_camera_status(camera_id, status)
