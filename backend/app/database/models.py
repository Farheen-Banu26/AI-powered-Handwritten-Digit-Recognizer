"""
Database ORM Models.
Stores prediction records, per-digit confidence scores, input modalities, and latency.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, JSON
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class PredictionRecord(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    input_type = Column(String(50), nullable=False)  # DRAWING, UPLOAD, WEBCAM
    recognized_number = Column(String(100), nullable=False)
    digit_count = Column(Integer, default=1)
    average_confidence = Column(Float, nullable=False)
    per_digit_data = Column(JSON, nullable=False)  # List of {digit, confidence, probabilities, is_uncertain}
    has_low_confidence = Column(Integer, default=0) # 1 if any digit < 0.70
    processing_time_ms = Column(Float, nullable=False)
    image_preview = Column(Text, nullable=True)  # Base64 annotated preview
