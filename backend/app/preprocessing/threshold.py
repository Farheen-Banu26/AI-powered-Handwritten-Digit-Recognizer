"""
Thresholding and Binarization Module for Real-World Webcam & Scanned Documents.
Handles uneven lighting, shadows, colored papers, and low contrast backgrounds.
Ensures foreground digits are standardized to white (255) on black background (0).
"""

import cv2
import numpy as np
from typing import Tuple

def estimate_background_polarity(gray_image: np.ndarray) -> str:
    """
    Determines if the image is dark-ink-on-light-paper ('light') or light-on-dark ('dark').
    Samples outer border frames and quantile brightness.
    """
    h, w = gray_image.shape
    border_thickness = max(2, min(h, w) // 20)
    
    top = gray_image[:border_thickness, :]
    bottom = gray_image[-border_thickness:, :]
    left = gray_image[:, :border_thickness]
    right = gray_image[:, -border_thickness:]
    
    border_pixels = np.concatenate([top.ravel(), bottom.ravel(), left.ravel(), right.ravel()])
    median_border = float(np.median(border_pixels))
    
    return "light" if median_border > 120 else "dark"

def binarize_image(gray_image: np.ndarray, method: str = "adaptive") -> np.ndarray:
    """
    Binarizes grayscale image to produce pure white strokes (255) on black background (0).
    Uses a hybrid of Adaptive Gaussian and Otsu thresholding for webcam shadows.
    """
    polarity = estimate_background_polarity(gray_image)

    if method == "adaptive":
        # Block size scaled to image resolution
        h, w = gray_image.shape
        block_size = max(15, (min(h, w) // 25) * 2 + 1)
        
        if polarity == "light":
            binary = cv2.adaptiveThreshold(
                gray_image, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY_INV, block_size, C=10
            )
        else:
            binary = cv2.adaptiveThreshold(
                gray_image, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY, block_size, C=10
            )
    else:
        # Otsu thresholding
        _, binary = cv2.threshold(gray_image, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        if polarity == "light":
            binary = cv2.bitwise_not(binary)

    return binary

def clean_binary_noise(binary_image: np.ndarray) -> np.ndarray:
    """
    Cleans salt-and-pepper camera sensor noise and bridges minor hairline pen stroke breaks.
    """
    # Small morphological kernel to avoid merging closely spaced digits
    kernel_close = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    kernel_open = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    
    # Fill tiny gaps in handwriting strokes
    closed = cv2.morphologyEx(binary_image, cv2.MORPH_CLOSE, kernel_close, iterations=1)
    
    # Remove single-pixel noise artifacts
    opened = cv2.morphologyEx(closed, cv2.MORPH_OPEN, kernel_open, iterations=1)
    return opened
