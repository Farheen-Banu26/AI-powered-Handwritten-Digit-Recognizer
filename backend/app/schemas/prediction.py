"""
Pydantic Schemas for Prediction and History Endpoints.
"""

from typing import List, Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel, Field

class DigitResult(BaseModel):
    digit: int
    confidence: float
    probabilities: List[float] = Field(..., description="Softmax probabilities for digits 0-9")
    bounding_box: Optional[List[int]] = Field(None, description="[x, y, w, h]")
    preview: Optional[str] = Field(None, description="Base64 normalized 28x28 model input")
    original_crop: Optional[str] = Field(None, description="Base64 original high-res bounding box crop")
    gradcam_heatmap: Optional[str] = Field(None, description="Base64 Grad-CAM activation heatmap")
    gradcam_overlay: Optional[str] = Field(None, description="Base64 Grad-CAM superimposed on digit")
    explanation: Optional[str] = Field(None, description="Salient feature attribution explanation")
    is_uncertain: bool = False

class PredictRequest(BaseModel):
    image: str = Field(..., description="Base64 data URL or raw Base64 string")
    input_type: str = Field("DRAWING", description="DRAWING, UPLOAD, or WEBCAM")

class PredictResponse(BaseModel):
    recognized_number: str
    digit_count: int
    digits: List[DigitResult]
    average_confidence: float
    has_low_confidence: bool
    input_type: str
    processing_time_ms: float
    debug_visuals: Optional[Dict[str, str]] = None
    voice_text: str

class HistoryItemResponse(BaseModel):
    id: int
    timestamp: datetime
    input_type: str
    recognized_number: str
    digit_count: int
    average_confidence: float
    has_low_confidence: bool
    per_digit_data: List[Dict[str, Any]]
    processing_time_ms: float
    image_preview: Optional[str] = None

    class Config:
        from_attributes = True

class HistoryListResponse(BaseModel):
    total: int
    items: List[HistoryItemResponse]
