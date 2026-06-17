import io

import cv2
import numpy as np
from PIL import Image

DISPLAY_SIZE = 512  # square output for display/illustrated variants


def _pil_to_cv2(img: Image.Image) -> np.ndarray:
    return cv2.cvtColor(np.array(img.convert("RGB")), cv2.COLOR_RGB2BGR)


def _cv2_to_bytes(arr: np.ndarray, quality: int = 88) -> bytes:
    ok, buf = cv2.imencode(".jpg", arr, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not ok:
        raise ValueError("cv2 encode failed")
    return buf.tobytes()


def crop_and_resize(
    image_bytes: bytes,
    crop_x: float,
    crop_y: float,
    crop_w: float,
    crop_h: float,
) -> bytes:
    """
    Crop a fraction of the image (coords in 0–1 range) then resize to DISPLAY_SIZE×DISPLAY_SIZE.
    Returns JPEG bytes.
    """
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    w, h = img.size
    left = int(crop_x * w)
    top = int(crop_y * h)
    right = int((crop_x + crop_w) * w)
    bottom = int((crop_y + crop_h) * h)
    # clamp
    left, top = max(0, left), max(0, top)
    right, bottom = min(w, right), min(h, bottom)
    cropped = img.crop((left, top, right, bottom))
    resized = cropped.resize((DISPLAY_SIZE, DISPLAY_SIZE), Image.LANCZOS)
    buf = io.BytesIO()
    resized.save(buf, format="JPEG", quality=88)
    return buf.getvalue()


def cartoonify(image_bytes: bytes) -> bytes:
    """
    Convert a photo to a cartoon-style illustration using bilateral filtering
    and adaptive edge detection. Accepts and returns JPEG bytes.
    """
    img_pil = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    # cap at DISPLAY_SIZE so it matches the display variant dimensions
    img_pil.thumbnail((DISPLAY_SIZE, DISPLAY_SIZE), Image.LANCZOS)
    img = _pil_to_cv2(img_pil)

    color = img
    for _ in range(2):
        color = cv2.bilateralFilter(color, d=9, sigmaColor=75, sigmaSpace=75)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur = cv2.medianBlur(gray, 7)
    edges = cv2.adaptiveThreshold(
        blur, 255,
        cv2.ADAPTIVE_THRESH_MEAN_C,
        cv2.THRESH_BINARY,
        blockSize=9,
        C=9,
    )
    edges_3ch = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
    cartoon = cv2.bitwise_and(color, edges_3ch)

    return _cv2_to_bytes(cartoon, quality=88)
