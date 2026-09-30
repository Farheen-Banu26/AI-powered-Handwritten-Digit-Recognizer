import numpy as np
import cv2
import pytest
from app.preprocessing.segmentation import segment_digits

def test_single_digit_segmentation():
    # Blank canvas (100x100) with a single white circle (e.g. '0')
    img = np.zeros((100, 100), dtype=np.uint8)
    cv2.circle(img, (50, 50), 20, 255, 4)
    
    digits = segment_digits(img)
    assert len(digits) == 1
    assert "bbox" in digits[0]
    assert "roi" in digits[0]
    x, y, w, h = digits[0]["bbox"]
    assert 20 <= x <= 35
    assert 20 <= y <= 35

def test_multi_digit_left_to_right_sorting():
    # Canvas with three distinct digit shapes placed horizontally
    img = np.zeros((120, 400), dtype=np.uint8)
    
    # Draw Digit 1 at x=50
    cv2.line(img, (50, 20), (50, 100), 255, 6)
    # Draw Digit 2 at x=180
    cv2.rectangle(img, (170, 20), (210, 100), 255, 6)
    # Draw Digit 3 at x=310
    cv2.circle(img, (310, 60), 30, 255, 6)
    
    digits = segment_digits(img)
    assert len(digits) == 3
    
    # Verify strict Left -> Right coordinate progression
    x_coords = [d["bbox"][0] for d in digits]
    assert x_coords == sorted(x_coords)
    assert x_coords[0] < x_coords[1] < x_coords[2]

def test_empty_image_segmentation():
    empty = np.zeros((100, 100), dtype=np.uint8)
    digits = segment_digits(empty)
    assert len(digits) == 0
