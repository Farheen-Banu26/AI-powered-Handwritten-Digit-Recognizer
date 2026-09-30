import numpy as np
import cv2
import pytest
from app.preprocessing.grayscale import convert_to_grayscale, apply_denoising
from app.preprocessing.threshold import binarize_image, clean_binary_noise
from app.preprocessing.normalization import normalize_digit_roi

def test_grayscale_conversion():
    # 3-channel color image
    color_img = np.zeros((100, 100, 3), dtype=np.uint8)
    color_img[:, :] = [255, 128, 64]
    gray = convert_to_grayscale(color_img)
    assert gray.ndim == 2
    assert gray.shape == (100, 100)

def test_denoising():
    noise_img = np.random.randint(0, 256, (50, 50), dtype=np.uint8)
    denoised = apply_denoising(noise_img)
    assert denoised.shape == (50, 50)

def test_binarization_inversion():
    # Dark digit (0) on light background (255)
    light_paper = np.ones((100, 100), dtype=np.uint8) * 240
    # Draw dark line
    cv2.line(light_paper, (10, 10), (90, 90), 20, 5)
    
    binary = binarize_image(light_paper)
    # Output must have dark background (0) and white stroke (255)
    assert binary[0, 0] == 0  # Background inverted to black
    assert binary[50, 50] == 255  # Digit stroke inverted to white

def test_digit_normalization_shape_and_range():
    # Create sample digit ROI (e.g. vertical line for '1')
    digit_roi = np.zeros((60, 20), dtype=np.uint8)
    digit_roi[:, 8:12] = 255
    
    normalized = normalize_digit_roi(digit_roi)
    assert normalized.shape == (28, 28, 1)
    assert normalized.dtype == np.float32
    assert normalized.min() >= 0.0
    assert normalized.max() <= 1.0
    assert normalized.max() > 0.5  # Digit stroke exists
