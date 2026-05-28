from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class DetectedVehicle(BaseModel):
    track_id: int
    class_name: str
    confidence: float
    bbox: BoundingBox
    speed_kmh: Optional[float] = None
    plate_number: Optional[str] = None
    plate_confidence: Optional[float] = None


class DetectionResult(BaseModel):
    frame_id: int
    timestamp: datetime
    vehicles: list[DetectedVehicle]
    fps: float
    total_count: int


class ViolationCreate(BaseModel):
    vehicle_id: Optional[str] = None
    violation_type: str
    speed: Optional[float] = None
    image_url: Optional[str] = None
    proof_image_url: Optional[str] = None
    location: Optional[str] = None
    plate_number: Optional[str] = None
    camera_id: Optional[str] = None
    owner_name: Optional[str] = None
    owner_email: Optional[str] = None
    owner_phone: Optional[str] = None
    vehicle_type: Optional[str] = None
    fine_amount: Optional[float] = None
    output_video_url: Optional[str] = None
    notification_sent: bool = False
    is_demo_data: bool = False


class ViolationResponse(BaseModel):
    id: str
    violation_type: str
    speed: Optional[float] = None
    image_url: Optional[str] = None
    proof_image_url: Optional[str] = None
    location: Optional[str] = None
    plate_number: Optional[str] = None
    owner_name: Optional[str] = None
    owner_email: Optional[str] = None
    owner_phone: Optional[str] = None
    vehicle_type: Optional[str] = None
    fine_amount: Optional[float] = None
    timestamp: datetime
    status: str = "pending"
    notification_sent: bool = False
    is_demo_data: bool = False


class CameraCreate(BaseModel):
    camera_name: str
    stream_url: str
    location: str


class CameraResponse(BaseModel):
    id: str
    camera_name: str
    stream_url: str
    status: str
    location: str


class AnalyticsResponse(BaseModel):
    traffic_count: int
    violation_count: int
    avg_speed: float
    created_at: datetime


class OCRResult(BaseModel):
    plate_number: str
    confidence: float
    image_base64: Optional[str] = None


class VideoProcessResult(BaseModel):
    status: str
    input_video: str
    output_video_url: str
    total_frames: int
    total_vehicles: int
    total_violations: int
    violations: list[dict]
