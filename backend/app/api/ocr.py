"""
OCR endpoint — accepts an image and returns extracted plate text.
"""
import cv2
import numpy as np
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.ai.detection_engine import get_engine
from app.utils.schemas import OCRResult, BoundingBox

router = APIRouter(prefix="/api/ocr", tags=["ocr"])


@router.post("", response_model=OCRResult)
async def run_ocr(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(400, "Invalid image")
    engine = get_engine()
    h, w = frame.shape[:2]
    bbox = BoundingBox(x1=0, y1=0, x2=w, y2=h)
    result = engine._extract_plate(frame, bbox)
    if not result:
        raise HTTPException(404, "No plate detected")
    return result
