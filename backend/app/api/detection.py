"""
Detection API — single-frame inference, live MJPEG stream, and video upload processing.
"""
import asyncio
import os
import uuid
import cv2
import numpy as np
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse, JSONResponse

from app.ai.detection_engine import get_engine
from app.ai.violation_engine import evaluate_violations
from app.utils.schemas import DetectionResult, VideoProcessResult
from app.utils.image_utils import encode_image_base64, upload_violation_image
from app.utils.supabase_client import get_supabase
from app.config import get_settings

router = APIRouter(prefix="/api/detect", tags=["detection"])

UPLOAD_DIR = Path("uploads")
OUTPUT_VIDEO_DIR = Path("outputs/videos")
OUTPUT_PROOF_DIR = Path("outputs/proofs")

for d in [UPLOAD_DIR, OUTPUT_VIDEO_DIR, OUTPUT_PROOF_DIR]:
    d.mkdir(parents=True, exist_ok=True)


# ── Single frame inference ────────────────────────────────────
@router.post("", response_model=DetectionResult)
async def detect_frame(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(400, "Invalid image")
    engine = get_engine()
    result = engine.process_frame(frame)
    await evaluate_violations(result, frame)
    return result


# ── Live MJPEG stream ─────────────────────────────────────────
async def _webcam_stream():
    cap = cv2.VideoCapture("traffic.mp4")
    engine = get_engine()
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ret, frame = cap.read()
                if not ret:
                    break
            result = engine.process_frame(frame)
            annotated = engine.draw_annotations(frame, result)
            await evaluate_violations(result, frame)
            _, buffer = cv2.imencode(".jpg", annotated)
            yield (
                b"--frame\r\nContent-Type: image/jpeg\r\n\r\n"
                + buffer.tobytes()
                + b"\r\n"
            )
            await asyncio.sleep(0.03)
    finally:
        cap.release()


@router.get("/live-feed")
async def live_feed():
    return StreamingResponse(
        _webcam_stream(),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


# ── Video upload processing ───────────────────────────────────
FRAME_SKIP = 3        # process every Nth frame
MAX_FRAMES = 600      # cap for demo safety


@router.post("/video")
async def process_video(file: UploadFile = File(...)):
    """
    Accept uploaded video, process every FRAME_SKIP-th frame (default 3),
    up to MAX_FRAMES (default 600). Detects violations, saves annotated output.
    """
    if not file.filename:
        raise HTTPException(400, "No file provided")

    ext = Path(file.filename).suffix.lower()
    if ext not in {".mp4", ".avi", ".mov", ".mkv", ".webm"}:
        raise HTTPException(400, f"Unsupported format: {ext}. Use mp4/avi/mov/mkv/webm")

    job_id = uuid.uuid4().hex[:12]
    input_path = UPLOAD_DIR / f"{job_id}{ext}"
    output_path = OUTPUT_VIDEO_DIR / f"{job_id}_output.mp4"

    # Save uploaded file
    contents = await file.read()
    input_path.write_bytes(contents)

    engine = get_engine()
    cap = cv2.VideoCapture(str(input_path))

    if not cap.isOpened():
        raise HTTPException(400, "Cannot open video file")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames_in_video = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(output_path), fourcc, fps, (width, height))

    all_violations: list[dict] = []
    total_vehicles_seen = set()
    frames_processed = 0
    raw_frame_index = 0
    job_dedup: set = set()

    # Reset engine state for fresh processing
    engine._track_history.clear()
    engine._speed_history.clear()
    engine._frame_count = 0

    print(f"[video] Starting: {file.filename} | total_frames={total_frames_in_video} | skip={FRAME_SKIP} | max={MAX_FRAMES}")

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            raw_frame_index += 1

            # Frame skipping — only process every FRAME_SKIP-th frame
            if raw_frame_index % FRAME_SKIP != 0:
                writer.write(frame)  # write original (unprocessed) to keep video smooth
                continue

            frames_processed += 1
            if frames_processed > MAX_FRAMES:
                print(f"[video] MAX_FRAMES ({MAX_FRAMES}) reached — stopping early")
                break

            if frames_processed % 50 == 0:
                print(f"[video] Progress: {frames_processed} processed / {raw_frame_index} raw frames")

            result = engine.process_frame(frame)

            for v in result.vehicles:
                total_vehicles_seen.add(v.track_id)

            violations = await evaluate_violations(
                result, frame,
                location=f"Upload:{file.filename}",
                job_dedup=job_dedup,
            )

            for viol in violations:
                all_violations.append({
                    "violation_type": viol.violation_type,
                    "plate_number": viol.plate_number,
                    "owner_name": viol.owner_name,
                    "owner_email": viol.owner_email,
                    "owner_phone": viol.owner_phone,
                    "vehicle_type": viol.vehicle_type,
                    "speed": viol.speed,
                    "fine_amount": viol.fine_amount,
                    "proof_image_url": viol.proof_image_url,
                    "location": viol.location,
                })

            annotated = engine.draw_annotations(frame, result)
            writer.write(annotated)

    finally:
        cap.release()
        writer.release()

    # Try to upload output video to Supabase Storage
    output_video_url = f"/outputs/videos/{output_path.name}"
    try:
        settings = get_settings()
        supabase = get_supabase()
        video_bytes = output_path.read_bytes()
        dest = f"videos/{job_id}_output.mp4"
        supabase.storage.from_("processed-videos").upload(
            dest, video_bytes, {"content-type": "video/mp4"}
        )
        output_video_url = supabase.storage.from_("processed-videos").get_public_url(dest)
    except Exception:
        pass  # Fall back to local path

    return {
        "status": "completed",
        "job_id": job_id,
        "input_video": file.filename,
        "output_video_url": output_video_url,
        "total_frames": frames_processed,
        "total_vehicles": len(total_vehicles_seen),
        "total_violations": len(all_violations),
        "violations": all_violations,
    }
