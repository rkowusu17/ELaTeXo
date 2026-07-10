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
        """
        Pre-warm Texo (startup hook) — Pix2Tex is deliberately NOT loaded
        here. It's a fallback used only when Texo's output looks invalid,
        so eagerly loading it at startup means paying its full memory cost
        on every deploy regardless of whether it's ever actually used.
        Pix2TexService.predict() already lazy-loads on first real call
        (see pix2tex_service.py), so this just leaves that as the only
        load path — first fallback request pays a one-time load cost
        instead of every container start paying it upfront.
        """
        self.texo_service.load_model()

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
