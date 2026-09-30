# Backend API (FastAPI)

FastAPI REST backend serving computer vision preprocessing, CNN model inference, history tracking, and diagnostic health endpoints.

## 🚀 Running the Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation will be available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 📂 Architecture

- `app/api/`: REST routing (`/api/health`, `/api/predict`, `/api/history`)
- `app/core/`: Application settings and logging configuration
- `app/preprocessing/`: Image filters, segmentation, spatial ordering
- `app/models/`: CNN model loader and inference engine
- `app/database/`: SQLite session and history models
- `app/schemas/`: Pydantic input/output schemas
- `app/services/`: Pipeline orchestrator
- `tests/`: Automated pytest unit and integration tests
