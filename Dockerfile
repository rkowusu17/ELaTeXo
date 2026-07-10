FROM python:3.12-slim

# libglib2.0-0 for opencv-python-headless / pillow at runtime. libgl1 (OpenGL)
# isn't needed — that's only required by the GUI-capable opencv-python build,
# which nothing in this codebase uses (verified: no cv2.imshow/GUI calls).
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install CPU-only torch/torchvision first (the default PyPI wheels pull in
# multi-GB CUDA dependencies we don't need — this project runs OCR on CPU).
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# texo_service.py imports `texo.utils.config` (registers the custom
# 'my_hgnetv2' encoder with HF's AutoConfig) and `texo.data.processor` —
# both come from the Texo/ package, despite its own docstring's claim
# otherwise. Installed with --no-deps: Texo/pyproject.toml's main
# dependency list is a full training stack (lightning, datasets,
# onnxruntime-gpu, tensorboard, ...) that inference never touches. The
# actual runtime imports in that code path are hydra-core, omegaconf, and
# albumentations — everything else (torch, torchvision, transformers,
# opencv, pillow) is already covered by requirements.txt above.
COPY Texo/pyproject.toml Texo/README.md Texo/LICENSE ./Texo/
COPY Texo/src/ ./Texo/src/
RUN pip install --no-cache-dir hydra-core omegaconf albumentations \
    && pip install --no-cache-dir --no-deps ./Texo

# Pre-warm the Pix2Tex fallback so its weights are baked into the image
# instead of being downloaded on the first fallback request in production.
# Deliberately BEFORE the backend/model COPY below: this step has nothing
# to do with our own source, but Docker's layer cache is sequential — if
# it came after COPY backend/, every backend code change (i.e. constantly,
# during active development) would invalidate this layer too and force a
# ~115MB re-download on every single rebuild for no reason.
RUN python -c "from pix2tex.cli import LatexOCR; LatexOCR()"

# Backend source + local Texo model weights — cheap, frequently-changing,
# kept last so editing these doesn't bust any of the expensive layers above.
COPY backend/ ./backend/
COPY model/ ./model/

ENV TEXO_MODEL_PATH=./model
ENV PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${PORT}/health')" || exit 1

# Bind to 0.0.0.0, not localhost — main.py's __main__ block is dev-only and
# binds to localhost, which is unreachable from outside the container.
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
