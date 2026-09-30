"""
Grayscale and Filtering Module.
Provides grayscale conversion, contrast enhancement (CLAHE), and denoising.
"""

import cv2
import numpy as np

def convert_to_grayscale(image: np.ndarray) -> np.ndarray:
    """
    Converts 3-channel BGR image to single-channel 8-bit grayscale.
    """
    if len(image.shape) == 2:
        return image.copy()
    return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

def apply_denoising(gray_image: np.ndarray, method: str = "gaussian") -> np.ndarray:
    """
    Reduces high-frequency grain and camera sensor noise while preserving stroke edges.
    """
    if method == "bilateral":
        return cv2.bilateralFilter(gray_image, d=7, sigmaColor=50, sigmaSpace=50)
    elif method == "median":
        return cv2.medianBlur(gray_image, 3)
    else:
        return cv2.GaussianBlur(gray_image, (5, 5), 0)

def enhance_contrast(gray_image: np.ndarray) -> np.ndarray:
    """
    Applies Contrast Limited Adaptive Histogram Equalization (CLAHE) for uneven lighting.
    """
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    return clahe.apply(gray_image)
