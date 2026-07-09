FROM python:3.12-slim

# System libraries needed by opencv-python / pillow at runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install CPU-only torch/torchvision first (the default PyPI wheels pull in
# multi-GB CUDA dependencies we don't need — this project runs OCR on CPU).
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Backend source + local Texo model weights (see README: TexoService loads
# these directly, no dependency on the Texo/ package folder at runtime)
COPY backend/ ./backend/
COPY model/ ./model/

# Pre-warm the Pix2Tex fallback so its weights are baked into the image
# instead of being downloaded on the first fallback request in production.
RUN python -c "from pix2tex.cli import LatexOCR; LatexOCR()"

ENV TEXO_MODEL_PATH=./model
ENV PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${PORT}/health')" || exit 1

# Bind to 0.0.0.0, not localhost — main.py's __main__ block is dev-only and
# binds to localhost, which is unreachable from outside the container.
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
