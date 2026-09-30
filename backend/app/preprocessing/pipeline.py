"""
Master Computer Vision Preprocessing Pipeline.
Coordinates loading, grayscale conversion, contrast enhancement, denoising,
binarization, multi-digit segmentation, normalization, and visual debug artifact generation.
Optimized specifically for Digital Canvas, File Upload, and Live Webcam scenes.
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Optional
from app.preprocessing.image_loader import load_image_from_bytes, load_image_from_base64, image_to_base64
from app.preprocessing.segmentation import segment_handwritten_image, draw_digit_boxes
from app.preprocessing.normalization import normalize_digit_roi

class PreprocessingPipeline:
    def __init__(self, denoising_method: str = "gaussian", threshold_method: str = "otsu"):
        self.denoising_method = denoising_method
        self.threshold_method = threshold_method

    def process_image(
        self,
        image_input: Any,
        input_type: str = "DRAWING"
    ) -> Dict[str, Any]:
        """
        Executes unified complete preprocessing pipeline on image input.
        
        Args:
            image_input: Base64 string, bytes, or numpy BGR array.
            input_type: "DRAWING", "UPLOAD", or "WEBCAM".

        Returns:
            Dict containing:
                - segmented_tensors: np.ndarray of shape (N, 28, 28, 1)
                - bounding_boxes: List of (x, y, w, h)
                - digit_count: int
                - segmented_digits: List of dicts
                - image_bgr: np.ndarray
                - original_crops: List of Base64 strings (raw bounding box crops)
                - digit_previews: List of Base64 strings (28x28 normalized tensors)
                - debug_visuals: Dict with base64 encoded original, grayscale, illumination, binary, and annotated bounding boxes.
        """
        # 1. Load image to standard BGR
        if isinstance(image_input, str):
            image_bgr = load_image_from_base64(image_input)
        elif isinstance(image_input, bytes):
            image_bgr = load_image_from_bytes(image_input)
        elif isinstance(image_input, np.ndarray):
            image_bgr = image_input
        else:
            raise ValueError(f"Unsupported image input type: {type(image_input)}")

        input_type_upper = input_type.upper()
        is_canvas = (input_type_upper == "DRAWING")

        # 2. Unified segmentation pipeline
        seg_res = segment_handwritten_image(image_bgr, is_canvas=is_canvas)
        segmented_digits = seg_res["segmented_digits"]
        clean_binary = seg_res["binary"]
        gray_img = seg_res["grayscale"]
        illum_img = seg_res["illumination"]
        H, W = image_bgr.shape[:2]

        # 3. Normalization for CNN (28x28x1 centered by moments) and Raw Crops
        normalized_tensors = []
        digit_rois_base64 = []
        original_crops_base64 = []

        for digit in segmented_digits:
            tensor = normalize_digit_roi(digit["roi"])
            normalized_tensors.append(tensor)
            preview_img = (tensor.squeeze() * 255).astype(np.uint8)
            digit_rois_base64.append(image_to_base64(preview_img))

            bx, by, bw, bh = digit["bbox"]
            rx1 = max(0, bx)
            ry1 = max(0, by)
            rx2 = min(W, bx + bw)
            ry2 = min(H, by + bh)
            raw_crop = image_bgr[ry1:ry2, rx1:rx2]
            if raw_crop.size > 0:
                original_crops_base64.append(image_to_base64(raw_crop))
            else:
                original_crops_base64.append(image_to_base64(preview_img))

        if normalized_tensors:
            batch_tensors = np.stack(normalized_tensors, axis=0)
        else:
            batch_tensors = np.empty((0, 28, 28, 1), dtype=np.float32)

        # 4. Visual Debug Artifacts
        annotated_bgr = draw_digit_boxes(image_bgr, segmented_digits)

        return {
            "segmented_tensors": batch_tensors,
            "bounding_boxes": [d["bbox"] for d in segmented_digits],
            "digit_count": len(segmented_digits),
            "segmented_digits": segmented_digits,
            "image_bgr": image_bgr,
            "original_crops": original_crops_base64,
            "digit_previews": digit_rois_base64,
            "debug_visuals": {
                "original": image_to_base64(image_bgr),
                "grayscale": image_to_base64(gray_img),
                "illumination": image_to_base64(illum_img),
                "binary": image_to_base64(clean_binary),
                "annotated": image_to_base64(annotated_bgr)
            }
        }
