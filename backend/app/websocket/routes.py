"""
WebSocket endpoint — streams realtime detection events to the frontend.
"""
import asyncio
import cv2
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.websocket.manager import ws_manager
from app.ai.detection_engine import get_engine
from app.ai.violation_engine import evaluate_violations

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/detections")
async def detection_ws(websocket: WebSocket):
    await ws_manager.connect(websocket)
    cap = cv2.VideoCapture("traffic.mp4")
    engine = get_engine()
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ret, frame = cap.read()
                if not ret:
                    await asyncio.sleep(0.1)
                    continue
            result = engine.process_frame(frame)
            await evaluate_violations(result, frame)
            await websocket.send_text(result.model_dump_json())
            await asyncio.sleep(0.04)
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    finally:
        cap.release()


@router.websocket("/ws/alerts")
async def alerts_ws(websocket: WebSocket):
    """Dedicated alerts channel — receives violation broadcasts from ws_manager."""
    await ws_manager.connect(websocket)
    try:
        # Keep connection alive; violations are pushed via ws_manager.broadcast()
        while True:
            # Send a heartbeat every 20s so proxies don’t close the connection
            await asyncio.sleep(20)
            try:
                await websocket.send_text('{"type":"ping"}')
            except Exception:
                break
    except WebSocketDisconnect:
        pass
    finally:
        ws_manager.disconnect(websocket)
