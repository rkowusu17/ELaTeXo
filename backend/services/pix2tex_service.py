from pix2tex.cli import LatexOCR
from PIL import Image
import logging

class Pix2TexService:
    def __init__(self):
        self.model = None
        self.logger = logging.getLogger("Pix2TexService")

    def load_model(self):
        if self.model is None:
            self.logger.info("Loading Pix2Tex model...")
            self.model = LatexOCR()
            self.logger.info("Pix2Tex model loaded successfully.")

    def predict(self, image: Image.Image) -> str:
        """
        Predict LaTeX from image using Pix2Tex model.
        """
        if self.model is None:
            self.load_model()
        
        try:
            latex = self.model(image)
            return latex.strip()
        except Exception as e:
            self.logger.error(f"Pix2Tex prediction error: {e}")
            return ""
        
    def __call__(self, image: Image.Image) -> str:
        return self.predict(image)
