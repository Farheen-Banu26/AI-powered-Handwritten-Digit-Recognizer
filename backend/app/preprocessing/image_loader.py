"""
Image Loader Utility.
Supports Base64 strings, file byte streams, and file paths into standard OpenCV images.
"""

import io
import re
import base64
import numpy as np
import cv2
from PIL import Image
from typing import Union, Tuple, Optional

def load_image_from_bytes(data: bytes) -> np.ndarray:
    """
    Decodes raw image bytes into a BGR OpenCV numpy array.
    """
    nparr = np.frombuffer(data, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Could not decode image from byte buffer.")
    return image

def load_image_from_base64(base64_str: str) -> np.ndarray:
    """
    Decodes base64 string (including data:image/...;base64 prefixes) into OpenCV BGR image.
    """
    # Strip data URL prefix if present
    base64_data = re.sub(r'^data:image/.+;base64,', '', base64_str.strip())
    image_bytes = base64.b64decode(base64_data)
    
    # Handle alpha channel (e.g. transparent canvas backgrounds)
    pil_img = Image.open(io.BytesIO(image_bytes))
    if pil_img.mode in ('RGBA', 'LA') or (pil_img.mode == 'P' and 'transparency' in pil_img.info):
        # Create solid white background for transparent canvas strokes
        background = Image.new('RGB', pil_img.size, (255, 255, 255))
        background.paste(pil_img, mask=pil_img.split()[-1])
        image = cv2.cvtColor(np.array(background), cv2.COLOR_RGB2BGR)
    else:
        image = cv2.cvtColor(np.array(pil_img.convert('RGB')), cv2.COLOR_RGB2BGR)
        
    return image

def image_to_base64(image: np.ndarray, format: str = ".png") -> str:
    """
    Encodes an OpenCV image to a base64 Data URL for frontend visualization.
    """
    success, buffer = cv2.imencode(format, image)
    if not success:
        raise ValueError("Failed to encode image to base64.")
    b64_str = base64.b64encode(buffer).decode("utf-8")
    mime = "image/png" if format == ".png" else "image/jpeg"
    return f"data:{mime};base64,{b64_str}"
