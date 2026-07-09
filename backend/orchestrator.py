import logging
import asyncio
from PIL import Image
from backend.services.texo_service import TexoService
from backend.services.pix2tex_service import Pix2TexService
from backend.utils.latex_utils import LatexUtils
from typing import Dict, Any


class Orchestrator:
    def __init__(self, texo_model_path: str = "./model"):
        # model_path = local directory where Texo weights were downloaded
        self.texo_service = TexoService(model_path=texo_model_path)
        self.pix2tex_service = Pix2TexService()
        self.logger = logging.getLogger("Orchestrator")

    def load_models(self):
        """Pre-warm both models (startup hook)."""
        self.texo_service.load_model()
        self.pix2tex_service.load_model()

    async def predict_with_fallback(self, image: Image.Image) -> Dict[str, Any]:
        """
        Try Texo first (offloaded to thread). If output invalid → thread offload Pix2Tex.
        """
        self.logger.info("Running Texo OCR...")
        # Await thread thread pool isolation for heavy synchronous CPU inference
        texo_output = await asyncio.to_thread(self.texo_service.predict, image)
        texo_clean = LatexUtils.postprocess(texo_output)

        if not texo_clean or not LatexUtils.is_valid_latex(texo_clean):
            self.logger.info("Texo output invalid — falling back to Pix2Tex.")
            # Native fallback thread pool scheduling
            pix_output = await asyncio.to_thread(self.pix2tex_service.predict, image)
            pix_clean = LatexUtils.postprocess(pix_output)
            return {"latex": pix_clean, "model_used": "pix2tex", "fallback": True}

        return {"latex": texo_clean, "model_used": "texo", "fallback": False}
