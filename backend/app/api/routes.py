"""
API Endpoints: Health, Predictions (Canvas, Upload, Webcam), History, and Model Metrics.
"""

import os
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db, init_db
from app.database.models import PredictionRecord
from app.schemas.health import HealthResponse
from app.schemas.prediction import (
    PredictRequest,
    PredictResponse,
    HistoryListResponse,
    HistoryItemResponse
)
from app.services.recognition_service import get_recognition_service
from app.preprocessing.image_loader import image_to_base64

api_router = APIRouter()

# Ensure database tables exist on startup
init_db()

@api_router.get("/health", response_model=HealthResponse, tags=["Diagnostics"])
def health_check():
    model_exists = os.path.isfile(settings.MODEL_PATH)
    return HealthResponse(
        status="healthy",
        project=settings.PROJECT_NAME,
        version=settings.VERSION,
        model_loaded=model_exists,
        details={
            "debug": settings.DEBUG,
            "upload_dir": os.path.exists(settings.UPLOAD_DIR),
            "results_dir": os.path.exists(settings.RESULTS_DIR)
        }
    )

@api_router.post("/predict", response_model=PredictResponse, tags=["Recognition"])
def predict_image(
    payload: PredictRequest,
    db: Session = Depends(get_db)
):
    """
    Recognizes single or multi-digit handwritten numbers from Base64 encoded images.
    Input types: 'DRAWING', 'UPLOAD', 'WEBCAM'.
    """
    if not payload.image:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image payload is required."
        )

    service = get_recognition_service()
    try:
        response = service.process_and_predict(
            image_input=payload.image,
            input_type=payload.input_type,
            db=db
        )
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(e)}"
        )

@api_router.post("/predict/upload", response_model=PredictResponse, tags=["Recognition"])
async def predict_uploaded_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Recognizes handwritten numbers from uploaded image files (PNG, JPG, JPEG, WEBP).
    """
    allowed_extensions = (".png", ".jpg", ".jpeg", ".webp")
    filename = file.filename.lower() if file.filename else ""
    if not any(filename.endswith(ext) for ext in allowed_extensions):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format. Supported formats: {', '.join(allowed_extensions)}"
        )

    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty."
        )

    service = get_recognition_service()
    try:
        response = service.process_and_predict(
            image_input=file_bytes,
            input_type="UPLOAD",
            db=db
        )
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload processing failed: {str(e)}"
        )

@api_router.post("/predict/webcam", response_model=PredictResponse, tags=["Recognition"])
def predict_webcam_frame(
    payload: PredictRequest,
    db: Session = Depends(get_db)
):
    """
    Dedicated endpoint for live webcam frame captures.
    """
    service = get_recognition_service()
    return service.process_and_predict(
        image_input=payload.image,
        input_type="WEBCAM",
        db=db
    )

@api_router.get("/history", response_model=HistoryListResponse, tags=["History"])
def get_prediction_history(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """
    Retrieves previous recognition records with per-digit breakdown and latency metrics.
    """
    total = db.query(PredictionRecord).count()
    records = (
        db.query(PredictionRecord)
        .order_by(PredictionRecord.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    
    items = []
    for r in records:
        items.append(HistoryItemResponse(
            id=r.id,
            timestamp=r.timestamp,
            input_type=r.input_type,
            recognized_number=r.recognized_number,
            digit_count=r.digit_count,
            average_confidence=r.average_confidence,
            has_low_confidence=bool(r.has_low_confidence),
            per_digit_data=r.per_digit_data,
            processing_time_ms=r.processing_time_ms,
            image_preview=r.image_preview
        ))

    return HistoryListResponse(total=total, items=items)

@api_router.delete("/history/{record_id}", tags=["History"])
def delete_history_record(
    record_id: int,
    db: Session = Depends(get_db)
):
    """
    Deletes an individual history item by ID.
    """
    record = db.query(PredictionRecord).filter(PredictionRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="History record not found")
    db.delete(record)
    db.commit()
    return {"message": f"Record {record_id} deleted successfully"}

@api_router.delete("/history", tags=["History"])
def clear_all_history(db: Session = Depends(get_db)):
    """
    Clears all history records.
    """
    db.query(PredictionRecord).delete()
    db.commit()
    return {"message": "All history records cleared successfully"}

@api_router.get("/model/metrics", tags=["Model"])
def get_model_metrics():
    """
    Returns the CNN model's evaluation metrics (accuracy, precision, recall, confusion matrix).
    """
    eval_file = os.path.join(settings.ROOT_DIR, "ml", "evaluation", "evaluation_metrics.json")
    if os.path.isfile(eval_file):
        with open(eval_file, "r") as f:
            return json.load(f)
    return {
        "status": "Model evaluation metrics pending.",
        "test_accuracy": None
    }
