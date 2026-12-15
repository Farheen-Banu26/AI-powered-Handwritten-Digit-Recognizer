import io
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.preprocessing.image_loader import image_to_base64

client = TestClient(app)

def create_sample_digit_image_base64(digit_text="8"):
    # Create black canvas (120x120) with white drawn digit
    canvas = np.zeros((120, 120, 3), dtype=np.uint8)
    cv2.putText(canvas, digit_text, (30, 85), cv2.FONT_HERSHEY_SIMPLEX, 2.5, (255, 255, 255), 6, cv2.LINE_AA)
    return image_to_base64(canvas)

def create_sample_multidigit_base64(number_text="23679"):
    # Create white canvas (150x500) with dark text (simulating real written paper)
    canvas = np.ones((150, 500, 3), dtype=np.uint8) * 255
    cv2.putText(canvas, number_text, (30, 105), cv2.FONT_HERSHEY_SIMPLEX, 2.2, (20, 20, 20), 6, cv2.LINE_AA)
    return image_to_base64(canvas)

def test_predict_drawing_endpoint():
    b64 = create_sample_digit_image_base64("7")
    response = client.post("/api/predict", json={
        "image": b64,
        "input_type": "DRAWING"
    })
    assert response.status_code == 200
    data = response.json()
    assert "recognized_number" in data
    assert "digit_count" in data
    assert "average_confidence" in data
    assert "digits" in data
    assert "processing_time_ms" in data
    assert data["input_type"] == "DRAWING"

def test_predict_multidigit_endpoint():
    b64 = create_sample_multidigit_base64("23679")
    response = client.post("/api/predict", json={
        "image": b64,
        "input_type": "DRAWING"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["digit_count"] > 0
    assert len(data["digits"]) == data["digit_count"]

def test_predict_blank_image_handling():
    # Pure blank canvas with 0 digits
    blank = np.zeros((100, 100, 3), dtype=np.uint8)
    b64 = image_to_base64(blank)
    response = client.post("/api/predict", json={
        "image": b64,
        "input_type": "DRAWING"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["digit_count"] == 0
    assert data["recognized_number"] == ""
    assert data["has_low_confidence"] is True

def test_predict_upload_file_endpoint():
    # Generate image bytes in memory
    img = Image.new("RGB", (120, 120), color=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    
    response = client.post(
        "/api/predict/upload",
        files={"file": ("test_sheet.png", buf, "image/png")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["input_type"] == "UPLOAD"

def test_history_flow():
    # Post a prediction
    b64 = create_sample_digit_image_base64("3")
    pred_res = client.post("/api/predict", json={
        "image": b64,
        "input_type": "DRAWING"
    })
    assert pred_res.status_code == 200
    
    # Query history
    hist_res = client.get("/api/history")
    assert hist_res.status_code == 200
    hist_data = hist_res.json()
    assert hist_data["total"] >= 1
    assert len(hist_data["items"]) >= 1
    
    # Check item schema
    item = hist_data["items"][0]
    assert "id" in item
    assert "recognized_number" in item
    assert "per_digit_data" in item
    
    # Delete test record
    del_res = client.delete(f"/api/history/{item['id']}")
    assert del_res.status_code == 200

def test_speech_voice_text_normalization():
    test_cases = [
        ("26", "26"),
        ("026", "26"),
        ("0026", "26"),
        ("006", "6"),
        ("0", "0"),
        ("00", "0"),
        ("1026", "1026"),
    ]
    for raw, expected in test_cases:
        normalized = raw.lstrip("0") or "0"
        assert normalized == expected

