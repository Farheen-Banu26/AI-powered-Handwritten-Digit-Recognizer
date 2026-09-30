"""
Digit Segmentation and Spatial Ordering Module.
Detects individual digit bounding boxes from single and multi-digit handwritten inputs.
Features:
  - Multi-stage component graph grouping (merging fragmented sub-strokes into discrete digits).
  - Relative scale noise & margin smudge rejection.
  - Automatic writing orientation detection (Horizontal vs Vertical layouts).
  - Non-overlapping distinct digit separation (preserves separate adjacent characters).
  - Touching digit splitting via vertical projection profile valley analysis.
  - Adaptive local paper background subtraction for photographic and scanned documents.
"""

import cv2
import numpy as np
from typing import List, Tuple, Dict, Any, Optional
from app.core.config import settings

def split_touching_digit(
    roi: np.ndarray,
    bbox: Tuple[int, int, int, int],
    med_h: Optional[float] = None
) -> List[Dict[str, Any]]:
    """
    Splits actually touching digits using vertical projection profile valley detection.
    Guarantees that wide single digits (e.g. '2', '4', '7', '0') are preserved as single units
    unless there is a verified deep topological valley separating two distinct character masses.
    """
    x, y, w, h = bbox
    aspect_ratio = w / float(h) if h > 0 else 1.0
    
    # Single digits can have aspect ratio up to 1.55 (wide 7, wide 2, wide 4).
    # Two digits touching side by side have aspect ratio >= 1.60.
    if aspect_ratio < 1.60:
        return [{
            "bbox": bbox,
            "roi": roi,
            "aspect_ratio": round(aspect_ratio, 2)
        }]

    if med_h is not None and w < 1.35 * med_h:
        return [{
            "bbox": bbox,
            "roi": roi,
            "aspect_ratio": round(aspect_ratio, 2)
        }]

    proj = np.sum(roi > 0, axis=0)  # foreground pixels per column
    mid_start = int(w * 0.25)
    mid_end = int(w * 0.75)
    if mid_end <= mid_start:
        return [{"bbox": bbox, "roi": roi, "aspect_ratio": round(aspect_ratio, 2)}]

    left_peak = int(np.max(proj[:mid_start])) if mid_start > 0 else int(np.max(proj))
    right_peak = int(np.max(proj[mid_end:])) if mid_end < w else int(np.max(proj))
    min_peak = min(left_peak, right_peak)

    split_offset = int(np.argmin(proj[mid_start:mid_end]))
    split_col = mid_start + split_offset
    min_val = int(proj[split_col])

    valley_ratio = min_val / float(min_peak) if min_peak > 0 else 1.0

    # Must be a true valley (constriction/thin bridge) between two distinct character mass concentrations
    is_valid_touching = (
        min_peak >= 8 and
        (valley_ratio <= 0.35 or min_val <= 4) and
        split_col >= 8 and
        (w - split_col) >= 8
    )

    if not is_valid_touching:
        return [{
            "bbox": bbox,
            "roi": roi,
            "aspect_ratio": round(aspect_ratio, 2)
        }]

    left_roi = roi[:, :split_col]
    right_roi = roi[:, split_col:]
    left_w = split_col
    right_w = w - split_col

    return [
        {
            "bbox": (x, y, left_w, h),
            "roi": left_roi,
            "aspect_ratio": round(left_w / float(h), 2)
        },
        {
            "bbox": (x + split_col, y, right_w, h),
            "roi": right_roi,
            "aspect_ratio": round(right_w / float(h), 2)
        }
    ]

def filter_paper_border_artifacts(
    components: List[Dict[str, Any]],
    img_h: int,
    img_w: int
) -> List[Dict[str, Any]]:
    """
    Removes boundary lines produced by paper edges, margins, scanning borders, and framing edges.
    Preserves tall handwritten digits (like '1') that naturally span 50-85% of cropped ROI height.
    """
    filtered = []
    for c in components:
        x, y, w, h = c["bbox"]
        
        # 1. Any component spanning >= 95% of full image width or height is an outer camera/crop border
        if w >= int(img_w * 0.95) or h >= int(img_h * 0.95):
            continue
            
        # 2. Any long thin edge line flush against the image perimeter (within 6px of boundary)
        is_perimeter_flush = (x <= 6 or x + w >= img_w - 6 or y <= 6 or y + h >= img_h - 6)
        if is_perimeter_flush and (h >= 0.85 * img_h or w >= 0.85 * img_w):
            aspect = (w / float(h)) if h > 0 else 1.0
            if aspect > 4.0 or aspect < 0.20:
                continue
            
        filtered.append(c)
    return filtered

def group_components_into_digits(
    components: List[Dict[str, Any]],
    med_h: float,
    max_h: float,
    img_h: int,
    img_w: int
) -> List[Tuple[int, int, int, int]]:
    """
    Builds an adjacency graph over stroke components and merges connected sub-strokes into discrete digits.
    Handles vertically stacked loops ('3', '8'), crossbars ('4', '5'), and multi-stroke pen paths ('7'),
    while strictly preserving separate adjacent characters.
    """
    n = len(components)
    if n == 0:
        return []
    if n == 1:
        return [components[0]["bbox"]]

    ref_h = max(max_h, 1.3 * med_h)
    adj = {i: set() for i in range(n)}

    for i in range(n):
        for j in range(i + 1, n):
            c1 = components[i]
            c2 = components[j]
            x1, y1, w1, h1 = c1["bbox"]
            x2, y2, w2, h2 = c2["bbox"]

            h_overlap = max(0, min(x1 + w1, x2 + w2) - max(x1, x2))
            v_gap = max(0, max(y1, y2) - min(y1 + h1, y2 + h2))
            h_gap = max(0, max(x1, x2) - min(x1 + w1, x2 + w2))
            combined_w = max(x1 + w1, x2 + w2) - min(x1, x2)
            combined_h = max(y1 + h1, y2 + h2) - min(y1, y2)

            # Both are full-sized characters sitting side by side with a positive horizontal gap
            both_major = (h1 >= 0.55 * med_h and h2 >= 0.55 * med_h)
            if both_major and h_gap > 0:
                # Two distinct side-by-side digits MUST NOT merge!
                continue

            should_group = False

            # Case A: Vertical stacking of loops/strokes (e.g. '3', '8', top bar of '5', crossbars of '4')
            if (h_overlap >= 0.15 * min(w1, w2) or abs((x1 + w1/2.0) - (x2 + w2/2.0)) <= 0.45 * max(w1, w2)):
                if v_gap <= max(35, int(0.60 * ref_h)) and combined_w <= 1.25 * ref_h and combined_h <= 1.50 * ref_h:
                    should_group = True

            # Case B: Significant Horizontal Interpenetration of strokes (e.g. crossbar inside '4')
            if h_overlap >= 0.30 * min(w1, w2) and combined_w <= 1.25 * ref_h and combined_h <= 1.35 * ref_h:
                should_group = True

            # Case C: Tiny sub-stroke fragment attached to a dominant character (e.g. dot, tick, small broken piece)
            is_frag = (min(h1, h2) < 0.50 * med_h)
            if is_frag:
                if h_overlap > 0 or abs(c1["center"][0] - c2["center"][0]) <= 0.35 * ref_h:
                    center_dist = np.hypot(c1["center"][0] - c2["center"][0], c1["center"][1] - c2["center"][1])
                    if center_dist <= 0.55 * ref_h and combined_w <= 1.25 * ref_h:
                        should_group = True
                elif h_gap <= max(8, int(0.12 * ref_h)) and v_gap <= max(8, int(0.12 * ref_h)):
                    if combined_w <= 1.15 * ref_h and combined_h <= 1.30 * ref_h:
                        should_group = True

            if should_group:
                adj[i].add(j)
                adj[j].add(i)

    # Find connected components of adjacency graph
    visited = set()
    digit_boxes = []

    for i in range(n):
        if i not in visited:
            group = []
            queue = [i]
            visited.add(i)
            while queue:
                curr = queue.pop(0)
                group.append(curr)
                for neighbor in adj[curr]:
                    if neighbor not in visited:
                        visited.add(neighbor)
                        queue.append(neighbor)

            gx1 = min(components[idx]["bbox"][0] for idx in group)
            gy1 = min(components[idx]["bbox"][1] for idx in group)
            gx2 = max(components[idx]["bbox"][0] + components[idx]["bbox"][2] for idx in group)
            gy2 = max(components[idx]["bbox"][1] + components[idx]["bbox"][3] for idx in group)
            gw = gx2 - gx1
            gh = gy2 - gy1

            # Validate proposed box height against median height
            if gh >= 0.25 * med_h:
                digit_boxes.append((gx1, gy1, gw, gh))

    return digit_boxes

def segment_handwritten_image(
    image_bgr: np.ndarray,
    is_canvas: bool = False
) -> Dict[str, Any]:
    """
    Unified, robust Computer Vision segmentation pipeline for all handwritten inputs
    (Image Upload, Webcam Crop, and Digital Canvas).
    """
    H, W = image_bgr.shape[:2]

    # 1. Grayscale & Contrast / Background Isolation
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY) if len(image_bgr.shape) == 3 else image_bgr.copy()

    if is_canvas:
        # Digital Canvas: High contrast synthetic strokes
        mean_val = np.mean(gray)
        if mean_val > 127:
            _, binary = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY_INV)
        else:
            _, binary = cv2.threshold(gray, 50, 255, cv2.THRESH_BINARY)
        dark_ink = binary
    else:
        # Document / Photographic / Webcam Crop:
        # Subtract low-frequency paper background to isolate dark ink from shadows/paper tint
        blur_k = max(25, (min(H, W) // 16) * 2 + 1)
        bg_blur = cv2.GaussianBlur(gray, (blur_k, blur_k), 0)
        dark_ink = cv2.subtract(bg_blur, gray)
        _, binary = cv2.threshold(dark_ink, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    # 2. Morphological cleanup
    k_open = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    k_close = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    cleaned = cv2.morphologyEx(binary, cv2.MORPH_OPEN, k_open, iterations=1)
    cleaned = cv2.morphologyEx(cleaned, cv2.MORPH_CLOSE, k_close, iterations=1)

    # 3. Extract Connected Components
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(cleaned, connectivity=8)

    components = []
    min_area = max(10, int(H * W * 0.00010))
    min_dim = max(5, int(min(H, W) * 0.015))

    for label in range(1, num_labels):
        bx = stats[label, cv2.CC_STAT_LEFT]
        by = stats[label, cv2.CC_STAT_TOP]
        bw = stats[label, cv2.CC_STAT_WIDTH]
        bh = stats[label, cv2.CC_STAT_HEIGHT]
        area = stats[label, cv2.CC_STAT_AREA]
        cx, cy = centroids[label]

        if area < min_area or max(bw, bh) < min_dim:
            continue
        if bw >= W * 0.95 or bh >= H * 0.95:
            continue

        components.append({
            "bbox": (bx, by, bw, bh),
            "area": area,
            "center": (cx, cy)
        })

    # 4. Filter paper border edge artifacts (if photographic document)
    if not is_canvas:
        filtered_border = filter_paper_border_artifacts(components, H, W)
    else:
        filtered_border = components

    if not filtered_border:
        return {
            "segmented_digits": [],
            "binary": cleaned,
            "grayscale": gray,
            "illumination": dark_ink,
            "orientation": "HORIZONTAL"
        }

    # 5. Dominant scale and relative noise filtering
    major_heights = [c["bbox"][3] for c in filtered_border if c["bbox"][3] >= 12]
    med_h = float(np.median(major_heights)) if major_heights else float(np.median([c["bbox"][3] for c in filtered_border]))
    max_h = float(max([c["bbox"][3] for c in filtered_border]))

    # Relative noise rejection: eliminate isolated specks smaller than 15% of median digit height
    valid_components = []
    for c in filtered_border:
        bx, by, bw, bh = c["bbox"]
        if bh < 0.15 * med_h and bw < 0.15 * med_h:
            # Only keep if close to a major stroke
            has_major_neighbor = False
            for oc in filtered_border:
                if oc is not c and oc["bbox"][3] >= 0.40 * med_h:
                    dist = np.hypot(c["center"][0] - oc["center"][0], c["center"][1] - oc["center"][1])
                    if dist <= 0.60 * med_h:
                        has_major_neighbor = True
                        break
            if not has_major_neighbor:
                continue
        valid_components.append(c)

    if not valid_components:
        return {
            "segmented_digits": [],
            "binary": cleaned,
            "grayscale": gray,
            "illumination": dark_ink,
            "orientation": "HORIZONTAL"
        }

    # 6. Orientation Analysis
    all_x = [c["bbox"][0] for c in valid_components] + [c["bbox"][0] + c["bbox"][2] for c in valid_components]
    all_y = [c["bbox"][1] for c in valid_components] + [c["bbox"][1] + c["bbox"][3] for c in valid_components]
    span_x = max(all_x) - min(all_x)
    span_y = max(all_y) - min(all_y)

    y_centers = [c["center"][1] for c in valid_components]
    x_centers = [c["center"][0] for c in valid_components]
    var_y = np.var(y_centers) if len(y_centers) > 1 else 0
    var_x = np.var(x_centers) if len(x_centers) > 1 else 0

    if span_y > 1.8 * span_x and var_y > 2.0 * var_x and len(valid_components) >= 2:
        orientation = "VERTICAL"
    else:
        orientation = "HORIZONTAL"

    # 7. Component Graph Grouping into Discrete Digits
    grouped_boxes = group_components_into_digits(valid_components, med_h, max_h, H, W)

    # 8. Touching Digit Splitting & ROI Extraction
    final_digits = []
    for (bx, by, bw, bh) in grouped_boxes:
        pad = 3
        ry1 = max(0, by - pad)
        ry2 = min(H, by + bh + pad)
        rx1 = max(0, bx - pad)
        rx2 = min(W, bx + bw + pad)
        digit_roi = cleaned[ry1:ry2, rx1:rx2]

        split_results = split_touching_digit(digit_roi, (bx, by, bw, bh), med_h=med_h)
        final_digits.extend(split_results)

    # 9. Spatial Sorting according to orientation
    if orientation == "VERTICAL":
        final_digits.sort(key=lambda d: d["bbox"][1])  # Top to bottom
    else:
        final_digits.sort(key=lambda d: d["bbox"][0])  # Left to right

    return {
        "segmented_digits": final_digits,
        "binary": cleaned,
        "grayscale": gray,
        "illumination": dark_ink,
        "orientation": orientation
    }

# Backward compatibility aliases
def segment_digits(binary_image: np.ndarray, min_area: int = 40, min_height: int = 8, min_width: int = 3) -> List[Dict[str, Any]]:
    res = segment_handwritten_image(binary_image, is_canvas=True)
    return res["segmented_digits"]

def segment_webcam_frame(frame_bgr: np.ndarray) -> Dict[str, Any]:
    res = segment_handwritten_image(frame_bgr, is_canvas=False)
    return {
        "segmented_digits": res["segmented_digits"],
        "roi_bbox": None,
        "roi_binary": res["binary"],
        "roi_bgr": frame_bgr,
        "orientation": res["orientation"]
    }

def draw_digit_boxes(
    original_bgr: np.ndarray,
    segmented_digits: List[Dict[str, Any]],
    predicted_labels: Optional[List[str]] = None,
    region_bbox: Optional[Tuple[int, int, int, int]] = None
) -> np.ndarray:
    """
    Draws numbered bounding boxes with predicted class labels on an image copy.
    """
    debug_img = original_bgr.copy()

    if region_bbox:
        rx, ry, rw, rh = region_bbox
        cv2.rectangle(debug_img, (rx, ry), (rx + rw, ry + rh), (255, 180, 0), 2, cv2.LINE_AA)
        cv2.putText(
            debug_img, "Guide ROI", (rx + 6, max(22, ry + 20)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 180, 0), 1, cv2.LINE_AA
        )

    for idx, digit in enumerate(segmented_digits):
        x, y, w, h = digit["bbox"]
        cv2.rectangle(debug_img, (x, y), (x + w, y + h), (0, 220, 100), 2)
        
        pred_tag = f" #{idx+1} ({predicted_labels[idx]})" if (predicted_labels and idx < len(predicted_labels)) else f" #{idx+1}"
        label = f"BOX{pred_tag}"
        cv2.putText(
            debug_img, label, (x, max(18, y - 6)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 220, 100), 2, cv2.LINE_AA
        )
    return debug_img
