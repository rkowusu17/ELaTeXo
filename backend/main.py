import os
import shutil
import logging
import asyncio
import io
import uuid
from contextlib import asynccontextmanager

from PIL import Image
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# Local imports
from backend.orchestrator import Orchestrator
from backend.utils.pdf_utils import PDFProcessor, TextSegment, EquationSegment

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("FastAPI")

# ---------------------------------------------------------------------------
# Model init — must happen before lifespan so the objects exist
# ---------------------------------------------------------------------------
_default_texo_path = "./model" if os.path.exists("./model") else "alephpi/texo"
_texo_model_path = os.environ.get("TEXO_MODEL_PATH", _default_texo_path)

orchestrator = Orchestrator(texo_model_path=_texo_model_path)
pdf_processor = PDFProcessor()

# ---------------------------------------------------------------------------
# Lifespan — pre-warm both OCR models before accepting traffic
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Pre-warming OCR models — this may take 5-15 seconds...")
    await asyncio.to_thread(orchestrator.load_models)
    logger.info("✅ Models ready. Server is open for requests.")
    yield
    logger.info("Shutting down — releasing OCR models.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(title="LaTeX OCR API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://e-late-xo.vercel.app/", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OUTPUT_DIR = "outputs"
os.makedirs(OUTPUT_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Response models
# ---------------------------------------------------------------------------
class OCRResponse(BaseModel):
    latex: str            # Full assembled .tex document
    plain_text: str       # Raw prose lines (no equations)
    filename: str         # Name of the saved .tex file
    equations_found: int  # How many equation blocks were detected
    status: str
    timestamp: str


# ---------------------------------------------------------------------------
# Helper — build the full .tex document from mixed segments
# ---------------------------------------------------------------------------
async def _assemble_latex(segments, job_id: str) -> tuple[str, str, int]:
    """
    Walk the ordered segment list and build a complete LaTeX document.
    Returns (full_latex_str, plain_text_str, equation_count).

    TextSegment  → written verbatim as a LaTeX comment + text line.
    EquationSegment → sent to orchestrator OCR, wrapped in \\[...\\] or align*.
    """
    latex_lines = [
        r"\documentclass{article}",
        r"\usepackage{amsmath,amssymb}",
        r"\usepackage[T1]{fontenc}",
        r"\begin{document}",
        "",
    ]
    plain_lines: list[str] = []
    eq_count = 0

    for seg in segments:
        if isinstance(seg, TextSegment):
            # Prose — emit as-is (escaped for LaTeX)
            plain_lines.append(seg.text)
            latex_lines.append(seg.text + r"\\")

        elif isinstance(seg, EquationSegment):
            eq_count += 1
            latex_lines.append("")
            latex_lines.append(f"% Equation {eq_count} — {seg.source_text}")

            logger.info(f"[{job_id}] OCR equation {eq_count}: {seg.source_text}")
            result = await orchestrator.predict_with_fallback(seg.image)
            latex = result["latex"]
            model_used = result["model_used"]

            latex_lines.append(f"% Model: {model_used}")
            if seg.is_multi_line:
                latex_lines.append(r"\begin{align*}")
                latex_lines.append(latex)
                latex_lines.append(r"\end{align*}")
            else:
                latex_lines.append(f"\\[ {latex} \\]")
            latex_lines.append("")

    latex_lines.append(r"\end{document}")
    return "\n".join(latex_lines), "\n".join(plain_lines), eq_count


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {"message": "LaTeX OCR API is running 🚀"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/upload", response_model=OCRResponse)
async def upload_pdf(file: UploadFile = File(...)):
    """
    Full pipeline:
      1. Save uploaded PDF to a temp file.
      2. Extract ordered document segments (prose + equations) via pdfplumber.
      3. OCR each equation with Texo (→ Pix2Tex fallback).
      4. Assemble a complete .tex document preserving reading order.
      5. Save the .tex file, return JSON response.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    job_id = uuid.uuid4().hex
    temp_path = os.path.join(OUTPUT_DIR, f"tmp_{job_id}.pdf")

    # Save upload
    with open(temp_path, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    try:
        logger.info(f"[{job_id}] Processing: {file.filename}")

        # --- Stage 1: parse PDF into mixed segments (CPU-heavy, thread-offloaded)
        segments = await asyncio.to_thread(pdf_processor.extract_document, temp_path)

        total_text = sum(1 for s in segments if isinstance(s, TextSegment))
        total_eq = sum(1 for s in segments if isinstance(s, EquationSegment))
        logger.info(
            f"[{job_id}] Segments: {total_text} text, {total_eq} equation blocks"
        )

        # --- Stage 2: OCR and assemble .tex
        final_latex, plain_text, eq_count = await _assemble_latex(segments, job_id)

        # --- Stage 3: persist
        out_name = f"output_{job_id}.tex"
        out_path = os.path.join(OUTPUT_DIR, out_name)
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(final_latex)

        logger.info(f"[{job_id}] Done — {eq_count} equations. Saved: {out_path}")

        return OCRResponse(
            latex=final_latex,
            plain_text=plain_text,
            filename=out_name,
            equations_found=eq_count,
            status="success",
            timestamp=datetime.now().isoformat(),
        )

    except Exception as e:
        logger.error(f"[{job_id}] Pipeline error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/upload_image", response_model=OCRResponse)
async def upload_image(file: UploadFile = File(...)):
    """
    Single-image OCR endpoint (no PDF pipeline, no text segments).
    Accepts PNG / JPG / JPEG / WEBP.
    """
    if not file.filename.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
        raise HTTPException(
            status_code=400,
            detail="Only PNG, JPG, JPEG, and WEBP files are supported.",
        )

    job_id = uuid.uuid4().hex

    try:
        raw = await file.read()
        image = Image.open(io.BytesIO(raw)).convert("RGB")

        logger.info(f"[{job_id}] Image OCR: {file.filename}")
        result = await orchestrator.predict_with_fallback(image)
        latex = result["latex"]

        full_latex = "\n".join([
            r"\documentclass{article}",
            r"\usepackage{amsmath,amssymb}",
            r"\begin{document}",
            "",
            f"% Image OCR — {file.filename} (model: {result['model_used']})",
            f"\\[ {latex} \\]",
            "",
            r"\end{document}",
        ])

        return OCRResponse(
            latex=full_latex,
            plain_text="",
            filename=file.filename,
            equations_found=1,
            status="success",
            timestamp=datetime.now().isoformat(),
        )

    except Exception as e:
        logger.error(f"[{job_id}] Image OCR error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Dev entry-point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8000)
