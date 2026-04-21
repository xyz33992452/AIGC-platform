# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AIGC 视频生成平台 - An AI video generation platform for creating characters and motion transfer videos. Integrates with RunningHub AI API for text-to-image generation and motion transfer.

## Architecture

Monorepo structure with two main applications:

```
aigc-platform/
├── aigc-server/    # Backend: FastAPI + SQLAlchemy + SQLite + Huey
├── aigc-web/       # Frontend: Next.js 15 + React 19 + Tailwind CSS + Zustand
├── scripts/        # Startup scripts
└── docker-compose.yml
```

### Backend (aigc-server)

- **Framework**: FastAPI with SQLAlchemy ORM, SQLite database
- **Async Tasks**: Huey task queue (2 workers: generation, video processing)
- **Storage**: MinIO for object storage (local fallback if unavailable)
- **External API**: RunningHub adapter for AI generation services
- **Structure**:
  - `app/api/v1/` - API routes (auth, users, showcase, generation, video_process, assets, api_config)
  - `app/services/` - Business logic layer
  - `app/models/` - SQLAlchemy models (User, Work, GenerationTask, VideoTask, Asset, ApiConfig, Subscription)
  - `app/adapters/` - External API adapters (runninghub, content_safety)
  - `app/tasks/` - Huey async tasks (generation_tasks, video_tasks)
  - `app/utils/` - Utilities (security, pagination, storage, ffmpeg)

### Frontend (aigc-web)

- **Framework**: Next.js 15 with App Router, React 19
- **State**: Zustand stores in `lib/store/`
- **API Layer**: Axios client in `lib/api/` with modular API files
- **Routes**: Route groups `(auth)/` for login/register, `(main)/` for authenticated pages
- **Design System**: RunwayML cinematic dark theme (see DESIGN.md)

## Commands

### Docker Deployment
```bash
# Start all services (web, api, workers, minio)
docker compose up -d --build

# View logs
docker compose logs -f api
docker compose logs -f web

# Stop services
docker compose down

# Full reset (clears data)
docker compose down -v
```

### Backend Development
```bash
cd aigc-server

# Install dependencies
pip install -r requirements.txt

# Start server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Start Huey worker (generation tasks)
python -m huey_consumer app.tasks.huey_app -w 2 -k thread

# Run all tests
pytest tests/ -v

# Run specific test file
pytest tests/test_auth.py -v

# Test coverage
pytest tests/ --cov=app --cov-report=html
```

### Frontend Development
```bash
cd aigc-web

# Install dependencies
npm install

# Start dev server
npm run dev

# Build production
npm run build

# Run lint
npm lint
```

### Windows Quick Start
```cmd
scripts\start-native.bat    # Native (no Docker)
scripts\start-docker.bat    # Docker deployment
```

### Linux/macOS Quick Start
```bash
./scripts/start-native.sh   # Native deployment
./scripts/start.sh          # Docker deployment
```

## API Endpoints

Base URL: `http://localhost:8000/api/v1`

| Module | Endpoint Pattern |
|--------|------------------|
| Auth | `/auth/register`, `/auth/login` |
| Assets | `/assets/characters`, `/assets/costumes`, `/assets/scenes`, `/assets/props` |
| Generation | `/generation/character`, `/generation/motion` |
| Video Tools | `/video-process/de-ai`, `/video-process/matting`, etc. |
| Showcase | `/showcase/works`, `/showcase/my-works` (public endpoints no auth) |
| API Config | `/api-config`, `/api-config/templates` |

Swagger docs: `http://localhost:8000/docs`

## Design System

Follow RunwayML cinematic dark theme (DESIGN.md):

- **Background**: Pure black `#000000`, surface `#1a1a1a`
- **Text**: Inter font, tight line-height (1.0-1.3), negative letter-spacing for display
- **Borders**: `#27272a` (barely visible), zero shadows
- **Labels**: Uppercase with letter-spacing (0.35px)
- **Philosophy**: Interface should be invisible - content dominates

## Key Implementation Notes

### Backend Patterns
- Services handle business logic, routes delegate to services
- AssetService uses lazy MinIO loading with local file fallback
- Generation/motion tasks are async via Huey workers
- API config supports multiple providers with failover

### Frontend Patterns
- API modules in `lib/api/` map to backend endpoints
- `typeToPath` mapping in assets.ts handles singular/plural endpoint differences
- Auth state in Zustand `authStore`
- Route groups separate auth pages from main app

### Authentication
- JWT tokens via python-jose, password hashing via bcrypt
- Token stored in Zustand, passed via Authorization header
- Public endpoints (showcase list/detail/tags) skip auth requirement

### Async Task Flow
1. Client POST creates task record → returns task_id
2. Huey worker picks up task, calls RunningHub API
3. Worker updates task status/result_url on completion
4. Client polls task endpoint for status updates