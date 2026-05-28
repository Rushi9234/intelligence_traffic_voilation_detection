"""
Vehicles repository — CRUD operations for the vehicles table in Supabase.
"""
from app.utils.supabase_client import get_supabase
from typing import Dict, Any, Optional

async def get_vehicle_by_plate(plate_number: str) -> Optional[Dict[str, Any]]:
    supabase = get_supabase()
    res = supabase.table("vehicles").select("*").eq("plate_number", plate_number).execute()
    return res.data[0] if res.data else None

async def create_vehicle(plate_number: str, vehicle_type: str) -> Dict[str, Any]:
    supabase = get_supabase()
    # Generate some mock owner details for demonstration purposes
    import random
    first_names = ["Rajesh", "Amit", "Priya", "Sunita", "Vikram", "Neha", "Rahul", "Sanjay", "Anjali", "Rohan"]
    last_names = ["Kumar", "Sharma", "Singh", "Patel", "Verma", "Gupta", "Joshi", "Mehta", "Reddy", "Nair"]
    owner_name = f"{random.choice(first_names)} {random.choice(last_names)}"
    owner_contact = f"+91-{random.randint(7000000000, 9999999999)}"
    
    data = {
        "plate_number": plate_number,
        "vehicle_type": vehicle_type,
        "owner_name": owner_name,
        "owner_contact": owner_contact,
        "blacklist_status": random.choice([False, False, False, True]) # 25% chance of being blacklisted for demo
    }
    res = supabase.table("vehicles").insert(data).execute()
    return res.data[0] if res.data else {}

async def get_all_vehicles() -> list[Dict[str, Any]]:
    supabase = get_supabase()
    res = supabase.table("vehicles").select("*").order("created_at", desc=True).execute()
    return res.data or []
