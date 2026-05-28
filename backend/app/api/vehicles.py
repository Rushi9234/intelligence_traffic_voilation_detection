from fastapi import APIRouter
from app.repositories.vehicles import get_all_vehicles

router = APIRouter(prefix="/api/vehicles", tags=["vehicles"])

@router.get("")
async def list_vehicles():
    return await get_all_vehicles()
