# SmartTraffic AI — Intelligent Traffic Violation Detection Platform

> Government-grade AI-powered smart city traffic surveillance system built with YOLOv8, DeepSORT, EasyOCR, FastAPI, Next.js 15, and Supabase.

---

## Architecture Overview

```
CCTV Cameras → YOLOv8 (best.pt) → DeepSORT Tracking → Speed Estimation
     → EasyOCR Plate Recognition → Violation Engine → Supabase DB
     → FastAPI WebSocket → Next.js Realtime Dashboard
```

**Stack:**
- Frontend: Next.js 15, TypeScript, Tailwind CSS, Framer Motion, Recharts, Zustand
- Backend: FastAPI, Python 3.11, async architecture
- AI: YOLOv8 (custom best.pt), DeepSORT, EasyOCR, OpenCV
- Database: Supabase (PostgreSQL + Auth + Storage + Realtime)
- Cache: Redis
- Deployment: Docker Compose, NGINX, AWS ECS, GitHub Actions

---

## Quick Start

### 1. Prerequisites

- Docker & Docker Compose
- Node.js 20+
- Python 3.11+
- Supabase account (free tier works)

### 2. Clone & Setup

```bash
git clone <repo-url>
cd smart-traffic-ai
```

### 3. Place your trained model

```bash
cp /path/to/best.pt ./ai-engine/best.pt
```

### 4. Configure Supabase

1. Create a new Supabase project at https://supabase.com
2. Go to SQL Editor → paste contents of `docs/supabase_schema.sql` → Run
3. Copy your project URL and keys from Settings → API

### 5. Configure environment variables

**Backend:**
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your Supabase credentials
```

**Frontend:**
```bash
cp frontend/.env.local.example frontend/.env.local
# Edit frontend/.env.local with your Supabase credentials
```

### 6. Run with Docker Compose

```bash
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## Manual Development Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # fill in your values
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local  # fill in your values
npm run dev
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (backend only) |
| `REDIS_URL` | Redis connection URL |
| `MODEL_PATH` | Path to best.pt model file |
| `CONFIDENCE_THRESHOLD` | YOLOv8 detection confidence (0.0–1.0) |
| `SPEED_LIMIT_KMH` | Speed limit for violation detection |
| `SECRET_KEY` | JWT secret key |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_API_URL` | Backend API URL |
| `NEXT_PUBLIC_WS_URL` | Backend WebSocket URL |

---

## API Reference

### Detection
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/detect` | Run inference on uploaded image |
| GET | `/api/detect/live-feed` | MJPEG live camera stream |

### Violations
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/violations?limit=50` | List violations |
| POST | `/api/violations` | Create violation record |
| GET | `/api/violations/{id}` | Get single violation |

### Cameras
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/cameras` | List all cameras |
| POST | `/api/cameras` | Register new camera |
| PATCH | `/api/cameras/{id}/status` | Update camera status |

### Analytics
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/analytics?days=7` | Get analytics data |

### OCR
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ocr` | Extract plate from image |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/reports/violations/pdf` | Download PDF report |

### WebSockets
| Endpoint | Description |
|---|---|
| `ws://host/ws/detections` | Realtime detection stream |
| `ws://host/ws/alerts` | Realtime violation alerts |

---

## Supabase Setup Guide

1. **Create project** at https://supabase.com/dashboard
2. **Run schema**: SQL Editor → New Query → paste `docs/supabase_schema.sql` → Run
3. **Enable Realtime**: Database → Replication → enable for `violations`, `notifications`, `analytics`
4. **Storage**: Already created by the SQL script (`violations` bucket)
5. **Auth**: Authentication → Settings → enable Email provider
6. **Get keys**: Settings → API → copy `URL`, `anon key`, `service_role key`

---

## User Roles

| Role | Access |
|---|---|
| `super_admin` | Full system access |
| `traffic_authority` | View + manage violations |
| `operator` | View dashboard + live feed |
| `analyst` | View analytics + reports |

---

## AI Model Details

The system uses your custom-trained `best.pt` YOLOv8 model trained on the Indian Driving Dataset (IDD).

**Detected classes:** car, motorcycle, bus, truck, auto_rickshaw, bicycle, person, van, tempo

**Pipeline:**
1. YOLOv8 inference on each frame
2. DeepSORT assigns persistent track IDs
3. Speed estimated from pixel displacement over time
4. EasyOCR extracts plate text every 15 frames
5. Violation engine checks speed against limit and fires alerts

**Calibration:** Edit `PIXELS_PER_METER` in `backend/app/ai/detection_engine.py` based on your camera height and angle.

---

## Running Tests

```bash
cd backend
pytest tests/ -v
```

---

## AWS ECS Deployment

1. Create ECR repositories: `smart-traffic-backend`, `smart-traffic-frontend`
2. Create ECS cluster: `smart-traffic-cluster`
3. Add GitHub secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, all Supabase keys
4. Push to `main` branch — GitHub Actions handles build, push, and deploy automatically

---

## Project Structure

```
smart-traffic-ai/
├── frontend/                    # Next.js 15 app
│   └── src/
│       ├── app/                 # Pages (dashboard, live, analytics, etc.)
│       ├── components/          # UI components
│       ├── hooks/               # useWebSocket
│       ├── lib/                 # Supabase client, API helpers
│       ├── store/               # Zustand global state
│       └── types/               # TypeScript types
├── backend/                     # FastAPI app
│   └── app/
│       ├── ai/                  # YOLOv8 + DeepSORT + violation engine
│       ├── api/                 # REST routers
│       ├── middleware/          # Auth middleware
│       ├── repositories/        # Supabase DB queries
│       ├── services/            # PDF report generation
│       ├── utils/               # Schemas, image utils, clients
│       ├── websocket/           # WS manager + routes
│       └── main.py
├── ai-engine/                   # Place best.pt here
├── infrastructure/
│   ├── nginx/nginx.conf
│   └── github-actions/deploy.yml
├── docs/
│   └── supabase_schema.sql
├── docker-compose.yml
└── README.md
```
