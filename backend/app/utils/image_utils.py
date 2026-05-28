import base64
import io
import uuid
from datetime import datetime
from PIL import Image
from app.utils.supabase_client import get_supabase
from app.config import get_settings


def encode_image_base64(frame) -> str:
    import cv2
    _, buffer = cv2.imencode(".jpg", frame)
    return base64.b64encode(buffer).decode("utf-8")


async def upload_violation_image(frame, violation_type: str) -> str:
    import cv2
    settings = get_settings()
    supabase = get_supabase()
    filename = f"{violation_type}/{datetime.utcnow().date()}/{uuid.uuid4()}.jpg"
    _, buffer = cv2.imencode(".jpg", frame)
    image_bytes = buffer.tobytes()
    supabase.storage.from_(settings.supabase_storage_bucket).upload(
        filename, image_bytes, {"content-type": "image/jpeg"}
    )
    public_url = supabase.storage.from_(settings.supabase_storage_bucket).get_public_url(filename)
    return public_url
