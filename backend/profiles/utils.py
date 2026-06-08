import os
import uuid
from pathlib import Path

import cv2
import numpy as np
from django.conf import settings
from PIL import Image


MAX_DIM = 600


def _resize_if_needed(img: np.ndarray) -> np.ndarray:
    h, w = img.shape[:2]
    if max(h, w) <= MAX_DIM:
        return img
    scale = MAX_DIM / max(h, w)
    return cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)


def cartoonify(input_path: str | Path) -> str:
    """
    Converts a photo to a cartoon-style illustration using bilateral filtering
    and adaptive edge detection. Returns the relative path (for ImageField storage).
    """
    img = cv2.imread(str(input_path))
    if img is None:
        raise ValueError("Cannot read image file")

    img = _resize_if_needed(img)

    # Smooth colors while preserving edges (applied twice for stronger effect)
    color = img
    for _ in range(2):
        color = cv2.bilateralFilter(color, d=9, sigmaColor=75, sigmaSpace=75)

    # Detect edges on the grayscale version
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur = cv2.medianBlur(gray, 7)
    edges = cv2.adaptiveThreshold(
        blur, 255,
        cv2.ADAPTIVE_THRESH_MEAN_C,
        cv2.THRESH_BINARY,
        blockSize=9,
        C=9,
    )

    # Overlay edges onto the smoothed color image
    edges_3ch = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
    cartoon = cv2.bitwise_and(color, edges_3ch)

    out_dir = Path(settings.MEDIA_ROOT) / "avatars" / "illustrated"
    out_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}.jpg"
    out_path = out_dir / filename
    cv2.imwrite(str(out_path), cartoon, [cv2.IMWRITE_JPEG_QUALITY, 90])

    return f"avatars/illustrated/{filename}"
