"""
Digit Normalization and MNIST Standardization Module.
Preserves aspect ratio, fits digit into a 20x20 box, centers it inside a 28x28 box
using center of mass (spatial image moments), and scales pixel values to [0.0, 1.0].
"""

import cv2
import numpy as np
import math

def normalize_digit_roi(roi: np.ndarray, target_size: int = 28, inner_box: int = 20) -> np.ndarray:
    """
    Standardizes cropped binary digit ROI into MNIST-compliant (28, 28, 1) tensor.
    
    Args:
        roi: 2D numpy array (white foreground on black background)
        target_size: Canvas size (28)
        inner_box: Max bounding dimension for the digit (20)

    Returns:
        np.ndarray of shape (28, 28, 1) with float32 values in [0.0, 1.0]
    """
    h, w = roi.shape
    if h == 0 or w == 0:
        return np.zeros((target_size, target_size, 1), dtype=np.float32)

    # 1. Resize preserving aspect ratio to fit inside (inner_box x inner_box)
    if h > w:
        factor = inner_box / float(h)
        new_h = inner_box
        new_w = max(1, int(round(w * factor)))
    else:
        factor = inner_box / float(w)
        new_w = inner_box
        new_h = max(1, int(round(h * factor)))

    resized = cv2.resize(roi, (new_w, new_h), interpolation=cv2.INTER_AREA)

    # 2. Pad to 28x28 centered geometrically first
    pad_top = (target_size - new_h) // 2
    pad_bottom = target_size - new_h - pad_top
    pad_left = (target_size - new_w) // 2
    pad_right = target_size - new_w - pad_left

    padded = cv2.copyMakeBorder(
        resized, pad_top, pad_bottom, pad_left, pad_right,
        cv2.BORDER_CONSTANT, value=0
    )

    # 3. Center by Center of Mass (Moments) matching MNIST standard
    shift_x, shift_y = get_best_shift(padded)
    shifted = shift_image(padded, shift_x, shift_y)

    # 4. Normalize to float32 [0.0, 1.0] and add channel dimension
    normalized = shifted.astype(np.float32) / 255.0
    return np.expand_dims(normalized, -1)

def get_best_shift(img: np.ndarray) -> tuple[float, float]:
    """
    Computes spatial shift required to center the image's center of mass at (14, 14).
    """
    cy, cx = ndimage_center_of_mass(img)
    rows, cols = img.shape
    shift_x = np.round(cols / 2.0 - cx).astype(int)
    shift_y = np.round(rows / 2.0 - cy).astype(int)
    return shift_x, shift_y

def ndimage_center_of_mass(img: np.ndarray) -> tuple[float, float]:
    """
    Calculates center of mass (y, x) using image spatial moments.
    """
    moments = cv2.moments(img)
    if moments["m00"] != 0:
        cx = moments["m10"] / moments["m00"]
        cy = moments["m01"] / moments["m00"]
        return cy, cx
    return img.shape[0] / 2.0, img.shape[1] / 2.0

def shift_image(img: np.ndarray, sx: int, sy: int) -> np.ndarray:
    """
    Applies affine translation to shift image by (sx, sy).
    """
    rows, cols = img.shape
    M = np.float32([[1, 0, sx], [0, 1, sy]])
    shifted = cv2.warpAffine(img, M, (cols, rows), borderValue=0)
    return shifted
