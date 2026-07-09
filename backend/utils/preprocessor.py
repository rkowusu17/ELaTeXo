import cv2
import numpy as np
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
from typing import Tuple

class Preprocessor:
    @staticmethod
    def preprocess_image(img: Image.Image, target_height: int = 384) -> Image.Image:
        """
        Enhanced preprocessing pipeline:
        - Grayscale conversion
        - Adaptive thresholding (Otsu)
        - Contrast enhancement
        - Unsharp mask filtering
        - Resizing to target height (maintaining aspect ratio)
        """
        try:
            # Convert to grayscale
            gray = img.convert('L')
            
            # Apply adaptive thresholding
            img_array = np.array(gray)
            _, thresh = cv2.threshold(img_array, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            
            # Convert back to PIL Image
            img_processed = Image.fromarray(thresh).convert('RGB')
            
            # Enhancements
            img_processed = ImageEnhance.Contrast(img_processed).enhance(1.8)
            img_processed = img_processed.filter(ImageFilter.UnsharpMask(radius=1, percent=120, threshold=2))
            
            # Resizing while maintaining aspect ratio
            w, h = img_processed.size
            if h != target_height:
                new_w = int(w * (target_height / h))
                img_processed = img_processed.resize((new_w, target_height), Image.Resampling.LANCZOS)
            
            return img_processed
        except Exception as e:
            print(f"Preprocessing error: {e}")
            return img

    @staticmethod
    def add_padding(img: Image.Image, padding: int = 25) -> Image.Image:
        """Add white padding to the image."""
        return ImageOps.expand(img, border=padding, fill='white')
