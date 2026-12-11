import io
import cv2
import numpy as np
from PIL import Image


def analyze_product_image(image_bytes: bytes) -> dict:
    """
    Computes objective OpenCV/Pillow image quality pre-check metrics
    (resolution, brightness, contrast, Laplacian sharpness).
    Does NOT claim defect detection from a trained CNN/vision model.
    """
    pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    width, height = pil_img.size
    np_img = np.array(pil_img)
    gray = cv2.cvtColor(np_img, cv2.COLOR_RGB2GRAY)

    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    adequate_lighting = 45.0 <= brightness <= 225.0
    adequate_sharpness = sharpness >= 25.0
    adequate_resolution = width >= 200 and height >= 200
    precheck_passed = adequate_lighting and adequate_sharpness and adequate_resolution

    return {
        "mode": "opencv_image_quality_precheck",
        "disclaimer": (
            "These metrics are real OpenCV image quality pre-checks (lighting, sharpness, resolution) "
            "to ensure the uploaded inspection photo is clear. Product stitch/fabric defect approval "
            "still requires manual inspector verification until a trained CV defect model is connected."
        ),
        "metrics": {
            "resolution": f"{width}x{height}",
            "brightness": round(brightness, 1),
            "contrast": round(contrast, 1),
            "sharpness": round(sharpness, 1),
            "adequateLighting": adequate_lighting,
            "adequateSharpness": adequate_sharpness,
            "imageQualityAdequate": precheck_passed,
        },
    }
