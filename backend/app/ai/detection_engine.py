"""
YOLOv8 + DeepSORT + EasyOCR inference pipeline.
Uses the custom-trained best.pt model for Indian traffic detection.
"""
import asyncio
import time
import cv2
import numpy as np
from datetime import datetime
from typing import Optional

import torch
# Monkeypatch torch.load to default to weights_only=False for PyTorch 2.6+ compatibility
_orig_torch_load = torch.load
def _patched_torch_load(*args, **kwargs):
    if 'weights_only' not in kwargs:
        kwargs['weights_only'] = False
    return _orig_torch_load(*args, **kwargs)
torch.load = _patched_torch_load

from ultralytics import YOLO
from deep_sort_realtime.deepsort_tracker import DeepSort
import easyocr

from app.config import get_settings
from app.utils.schemas import DetectedVehicle, DetectionResult, BoundingBox, OCRResult

settings = get_settings()

VEHICLE_CLASSES = {
    "car", "motorcycle", "bus", "truck", "auto_rickshaw",
    "bicycle", "person", "van", "tempo"
}

# Pixels-per-meter calibration (adjust per camera)
PIXELS_PER_METER = 8.0
FPS_ASSUMED = 25.0


class TrafficDetectionEngine:
    def __init__(self):
        self.model: Optional[YOLO] = None
        self.tracker: Optional[DeepSort] = None
        self.ocr_reader: Optional[easyocr.Reader] = None
        self._track_history: dict[int, list] = {}
        self._speed_history: dict[int, list] = {}
        self._frame_count = 0
        self._fps = 0.0
        self._last_fps_time = time.time()
        self._fps_frame_count = 0

    def load(self):
        self.model = YOLO(settings.model_path)
        self.tracker = DeepSort(max_age=30, n_init=3, max_iou_distance=0.7)
        self.ocr_reader = easyocr.Reader(["en"], gpu=False)

    def _estimate_speed(self, track_id: int, cx: float, cy: float) -> Optional[float]:
        history = self._track_history.setdefault(track_id, [])
        history.append((cx, cy, time.time()))
        if len(history) > 10:
            history.pop(0)
        if len(history) < 5:
            return None
        dx = history[-1][0] - history[0][0]
        dy = history[-1][1] - history[0][1]
        dt = history[-1][2] - history[0][2]
        if dt <= 0:
            return None
        pixel_dist = np.sqrt(dx**2 + dy**2)
        meters = pixel_dist / PIXELS_PER_METER
        speed_ms = meters / dt
        speed_kmh = speed_ms * 3.6
        speeds = self._speed_history.setdefault(track_id, [])
        speeds.append(speed_kmh)
        if len(speeds) > 5:
            speeds.pop(0)
        return float(np.mean(speeds))

    def _extract_plate(self, frame, bbox: BoundingBox) -> Optional[OCRResult]:
        try:
            x1, y1, x2, y2 = int(bbox.x1), int(bbox.y1), int(bbox.x2), int(bbox.y2)
            h, w = frame.shape[:2]
            # Crop lower third of vehicle for plate region
            plate_y1 = max(0, y1 + int((y2 - y1) * 0.6))
            crop = frame[plate_y1:min(y2, h), max(0, x1):min(x2, w)]
            if crop.size == 0:
                return None
            results = self.ocr_reader.readtext(crop, allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")
            if not results:
                return None
            best = max(results, key=lambda r: r[2])
            text = best[1].strip().replace(" ", "")
            conf = float(best[2])
            if len(text) < 4 or conf < 0.3:
                return None
            return OCRResult(plate_number=text, confidence=conf)
        except Exception:
            return None

    def process_frame(self, frame: np.ndarray) -> DetectionResult:
        self._frame_count += 1
        self._fps_frame_count += 1
        now = time.time()
        if now - self._last_fps_time >= 1.0:
            self._fps = self._fps_frame_count / (now - self._last_fps_time)
            self._fps_frame_count = 0
            self._last_fps_time = now

        results = self.model(frame, conf=settings.confidence_threshold, verbose=False)[0]
        detections = []
        for box in results.boxes:
            cls_id = int(box.cls[0])
            cls_name = self.model.names[cls_id]
            if cls_name.lower() not in VEHICLE_CLASSES:
                continue
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = float(box.conf[0])
            w = x2 - x1
            h = y2 - y1
            detections.append(([x1, y1, w, h], conf, cls_name))

        tracks = self.tracker.update_tracks(detections, frame=frame) if detections else []

        vehicles = []
        for track in tracks:
            if not track.is_confirmed():
                continue
            tid = track.track_id
            ltrb = track.to_ltrb()
            x1, y1, x2, y2 = ltrb
            cx = (x1 + x2) / 2
            cy = (y1 + y2) / 2
            bbox = BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2)
            speed = self._estimate_speed(tid, cx, cy)
            cls_name = track.det_class if hasattr(track, "det_class") else "vehicle"
            ocr = self._extract_plate(frame, bbox) if self._frame_count % 15 == 0 else None
            vehicles.append(DetectedVehicle(
                track_id=tid,
                class_name=cls_name,
                confidence=track.det_conf if hasattr(track, "det_conf") and track.det_conf else 0.9,
                bbox=bbox,
                speed_kmh=speed,
                plate_number=ocr.plate_number if ocr else None,
                plate_confidence=ocr.confidence if ocr else None,
            ))

        return DetectionResult(
            frame_id=self._frame_count,
            timestamp=datetime.utcnow(),
            vehicles=vehicles,
            fps=round(self._fps, 1),
            total_count=len(vehicles),
        )

    def draw_annotations(self, frame: np.ndarray, result: DetectionResult) -> np.ndarray:
        annotated = frame.copy()
        for v in result.vehicles:
            x1, y1, x2, y2 = int(v.bbox.x1), int(v.bbox.y1), int(v.bbox.x2), int(v.bbox.y2)
            color = (0, 255, 255)
            if v.speed_kmh and v.speed_kmh > settings.speed_limit_kmh:
                color = (0, 0, 255)
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
            label = f"#{v.track_id} {v.class_name}"
            if v.speed_kmh:
                label += f" {v.speed_kmh:.0f}km/h"
            if v.plate_number:
                label += f" [{v.plate_number}]"
            cv2.putText(annotated, label, (x1, y1 - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1)
        cv2.putText(annotated, f"FPS: {result.fps}", (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        cv2.putText(annotated, f"Vehicles: {result.total_count}", (10, 50), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        return annotated


# Singleton
_engine: Optional[TrafficDetectionEngine] = None


def get_engine() -> TrafficDetectionEngine:
    global _engine
    if _engine is None:
        _engine = TrafficDetectionEngine()
        _engine.load()
    return _engine
