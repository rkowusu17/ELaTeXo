import torch
from transformers import VisionEncoderDecoderModel, AutoTokenizer
from torchvision import transforms
from PIL import Image
import logging


# Lazily load Texo components to match the exact demo code pattern.
# Requires the `texo` package (see Texo/ — installed via
# `uv pip install -e .\Texo`, or in Docker: pip install --no-deps ./Texo
# plus hydra-core/omegaconf/albumentations, see Dockerfile).
def _get_image_processor():
    from texo.data.processor import EvalMERImageProcessor
    return EvalMERImageProcessor(image_size={"width": 384, "height": 384})


class TexoService:
    """
    Primary OCR service using the Texo model.

    Texo is a VisionEncoderDecoderModel for LaTeX OCR.
    Weights are downloaded from Hugging Face (alephpi/texo) and stored
    locally.  The model path defaults to './model' but can be overridden
    via the TEXO_MODEL_PATH environment variable.

    Requires the `texo` package (Texo/) at runtime — see _get_image_processor
    below for what it's used for and how it's installed.
    """

    def __init__(self, model_path: str = "./model"):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model_path = model_path
        self.model = None
        self.tokenizer = None
        self._image_processor = None
        self.logger = logging.getLogger("TexoService")

    @property
    def image_processor(self):
        if self._image_processor is None:
            self._image_processor = _get_image_processor()
        return self._image_processor

    def load_model(self):
        if self.model is None:
            self.logger.info(f"Loading Texo model from {self.model_path}...")
            
            # Formally import the model logic to trigger the HuggingFace AutoConfig
            # registry to map the custom 'my_hgnetv2' encoder.
            import texo.utils.config
            
            self.model = VisionEncoderDecoderModel.from_pretrained(
                self.model_path
            ).to(self.device)
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_path)
            self.logger.info("Texo model loaded successfully.")

    def predict(self, image: Image.Image) -> str:
        """
        Run Texo OCR on a PIL image with hallucination check.
        """
        if self.model is None:
            self.load_model()

        try:
            # TexoImageProcessor returns a (C, H, W) tensor; add batch dim
            pixel_values = self.image_processor(image).unsqueeze(0).to(self.device)
            outputs = self.model.generate(pixel_values=pixel_values)
            latex = self.tokenizer.batch_decode(outputs, skip_special_tokens=True)[0]
            latex = latex.strip()

            if self._is_hallucination(latex):
                self.logger.warning(f"Hallucination detected and suppressed: {latex[:50]}...")
                return "% [OCR Failed: Hallucination detected. Try a tighter crop or cleaner PDF.]"

            return latex
        except Exception as e:
            self.logger.error(f"Texo prediction error: {e}")
            return ""

    def _is_hallucination(self, text: str) -> bool:
        """
        Heuristic to detect common math model hallucinations:
        - Excessive repetition of single characters or small tokens (~ ~ ~ ~).
        - Suspiciously long output for a line-level crop.
        - Lack of variety in tokens.
        """
        if not text:
            return False

        # 1. Check for infinite repetition of small tokens (like ' ~ ' or ' \pi ')
        parts = text.split()
        if len(parts) > 15:
            # Count the most common token
            from collections import Counter
            counts = Counter(parts)
            most_common, freq = counts.most_common(1)[0]
            if freq / len(parts) > 0.6:  # If one token dominates > 60% of a long string
                return True

        # 2. Check for extreme length
        # A single line math equation usually doesn't exceed 400-500 characters
        if len(text) > 600:
            return True

        # 3. Specific garbage tokens from the user's screenshot
        if text.count("~") > 20:
            return True

        # 4. Spelled-out word: the model emits an ordinary word as a run
        # of isolated single-character tokens (e.g. "E u l e r s" instead
        # of recognizing "Eulers" as one word, or math altogether). A real
        # equation always has an operator/symbol between distinct
        # single-letter variables, so 4+ bare single-letter tokens in a
        # row with nothing but whitespace between them isn't normal math —
        # it's the model hallucinating a spelled-out word letter by letter.
        run = 0
        for token in parts:
            if len(token) == 1 and token.isalpha():
                run += 1
                if run >= 4:
                    return True
            else:
                run = 0

        return False
