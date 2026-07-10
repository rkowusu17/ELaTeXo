# LaTeX OCR Backend (Project-H-Texo)

Modular and scalable LaTeX OCR backend — **Texo** (primary) + **Pix2Tex** (fallback) — served via FastAPI, with GPU inference on Google Colab exposed through an ngrok tunnel.

---

## Architecture

```
project-H-Texo/
│
├── backend/
│   ├── main.py                  # FastAPI entry point  →  POST /upload, GET /health
│   ├── orchestrator.py          # Decision logic: Texo → Pix2Tex fallback
│   ├── services/
│   │   ├── texo_service.py      # Primary OCR  (VisionEncoderDecoderModel + TexoImageProcessor)
│   │   └── pix2tex_service.py   # Fallback OCR (pix2tex LatexOCR)
│   └── utils/
│       ├── pdf_utils.py         # PDF parsing & math-block detection
│       ├── preprocessor.py      # Bounding-box crop → pad → Otsu-threshold → resize
│       └── latex_utils.py       # LaTeX post-processing & validation
│
├── tests/
│   ├── conftest.py
│   ├── test_preprocessor.py
│   ├── test_latex_utils.py
│   ├── test_orchestrator.py
│   ├── test_pdf_processor.py
│   ├── test_api.py
│   └── fixtures/
│       └── generate_sample_pdf.py
│
├── outputs/                     # output.tex files written here
├── local_client.py              # Local CLI to call the backend server
├── pytest.ini
├── run_tests.ps1
└── requirements.txt
```

---

## Core Philosophy & Environment Separation

This project explicitly avoids relying on remote GPU instances (like Google Colab) for the primary backend execution. Because **Texo** is a highly efficient (~20M parameter) model, it runs efficiently on standard laptop CPUs.

**The functional realization for this pipeline is that the bottleneck is NOT GPU power or model size. The true bottlenecks are:**

1. Cropping quality
2. Layout & math-line detection
3. Preprocessing image noise
4. LaTeX normalization

Since the OCR model itself is remarkably competent within a closed mathematical vocabulary, overall accuracy is primarily dictated by how cleanly you feed it inputs from `pdfplumber`.

### Expected Architecture Separation

- **Local (Your PC):** Used for **all daily development**, execution, PDF parsing, smart cropping, post-processing, and Texo CPU API execution.
- **Cloud (AWS/Colab/RunPod):** Strictly reserved for benchmarking heavy experimental architectures or model fine-tuning. _Not to be used for the daily backend runtime loop._

---

## Design

| Layer              | Details                                                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **PDF extraction** | `pdfplumber` extracts math regions by keyword heuristics + character metadata                                                                                                              |
| **Preprocessing**  | Crop → white padding (25 px) → Otsu threshold → contrast enhance → resize 384 px tall                                                                                                      |
| **Primary OCR**    | `TexoService`: `VisionEncoderDecoderModel` + `AutoTokenizer` loaded from local weights; custom `TexoImageProcessor` (384×384 resize + ImageNet normalise) — **no texo package dependency** |
| **Fallback OCR**   | `Pix2TexService`: wraps `pix2tex.cli.LatexOCR`                                                                                                                                             |
| **Orchestration**  | `Orchestrator.predict_with_fallback()`: Texo first; if result is empty / too short → Pix2Tex                                                                                               |
| **API**            | FastAPI async endpoint, CORS enabled for frontend                                                                                                                                          |

---

## Setup and Local Development (CPU)

As a lightweight model (~20M parameters), Texo is explicitly designed to be fast and accessible. Therefore, we **strongly recommend running this entirely locally on your CPU** as your primary development workflow. You do not need a GPU or Google Colab for inference or daily development.

Building locally removes the fragility of remote sessions and allows you to focus on the true bottlenecks of this pipeline: PDF preprocessing, cropping quality, layout detection, and LaTeX normalization.

### 1. Unified Environment Setup (Python 3.12)

Because the project relies on heavily compiled AI tools, you **must use Python 3.12**. Bleeding edge versions (like Python 3.14) will crash because they lack pre-built PyPI wheels.

To create a single, unified virtual environment for the entire project, run the following commands from the root `project-H-Texo` folder:

```powershell
# 1. Create a root Python 3.12 environment using uv
python -m uv venv .venv --python 3.12

# 2. Install the backend requirements natively (bypasset terminal path issues!)
# requirements-dev.txt pulls in requirements.txt too, plus pytest/reportlab for
# the test suite — the Docker image only installs requirements.txt (see Dockerfile).
python -m uv pip install -r requirements-dev.txt --python .\.venv

# 3. Install the sub-folder Texo module into this environment locally
python -m uv pip install -e .\Texo --python .\.venv

# 4. NOW Activate it securely (You should see `(.venv)` in your terminal)
.\.venv\Scripts\activate
```

### 2. Download Texo Model Weights Locally

The primary OCR engine (`TexoService`) requires local model weights to execute offline and avoid HuggingFace authentication issues. Pull them using the provided script:

```powershell
python Texo\scripts\python\hf_hub.py pull
```

### 3. Start the Server

```bash
python -m backend.main
```

The FastAPI server will start on `http://localhost:8000` using your local CPU for inference.

### 4. Calling the API

From a new terminal on your local PC, you can process a PDF:

```powershell
# Health check
python local_client.py --url http://localhost:8000 --health

# Process a PDF
python local_client.py --url http://localhost:8000 --pdf "C:\path\to\doc.pdf"

# Custom output path
python local_client.py --url http://localhost:8000 --pdf doc.pdf --out results/out.tex
```

Output `.tex` will be saved to `outputs/output.tex` (or the path you specify).

---

_(Note: If you plan on trying alternative massive model architectures or fine-tuning, you may provision a proper persistent remote GPU server (like AWS/RunPod/Paperspace) or use Colab for experimentation. But for core backend development, local CPU execution is the standard)._

---

## API

| Endpoint  | Method | Body                                        | Returns                                              |
| --------- | ------ | ------------------------------------------- | ---------------------------------------------------- |
| `/upload` | `POST` | `multipart/form-data` — field `file` (.pdf) | JSON with `latex`, `filename`, `status`, `timestamp` |
| `/health` | `GET`  | —                                           | `{"status": "ok"}`                                   |

---

## How it works end-to-end

```
PDF upload
   │
   ▼
PDFProcessor.extract_equation_images()
   │  • pdfplumber: extract text + character metadata
   │  • detect math lines via keyword heuristics
   │  • group lines into single/multi-line equation blocks
   │  • crop bounding box with padding
   │  • preprocess: Otsu threshold → contrast → resize 384 px tall
   ▼
Orchestrator.predict_with_fallback()
   │
   ├─► TexoService.predict()      (primary)
   │       • TexoImageProcessor: resize 384×384, ToTensor, ImageNet norm
   │       • VisionEncoderDecoderModel.generate()
   │       • if result empty / too short ──────────────────────┐
   │                                                           │
   └─► Pix2TexService.predict()   (fallback)  ◄───────────────┘
           • pix2tex LatexOCR
   │
   ▼
LatexUtils.postprocess()
   │  • symbol replacements (·→\cdots, etc.)
   ▼
Assemble full .tex document
   │  • single eqs → \[ … \]
   │  • multi-line eqs → \begin{align*} … \end{align*}
   ▼
Save to outputs/output.tex
Return JSON response
```

---

## Testing

```powershell
# Run full suite (auto-generates PDF fixture if missing)
.\run_tests.ps1

# Run a single file
python -m pytest tests/test_latex_utils.py -v

# Filter by name
python -m pytest -k "fallback or padding"
```

| Test file               | Coverage                                                 |
| ----------------------- | -------------------------------------------------------- |
| `test_preprocessor.py`  | Image resizing, padding, Otsu threshold                  |
| `test_latex_utils.py`   | Postprocess replacements, validity checks                |
| `test_orchestrator.py`  | All fallback paths (fully mocked, offline)               |
| `test_pdf_processor.py` | Math detection, char filtering, bbox math                |
| `test_api.py`           | `/upload` + `/health` endpoints (TestClient, mocked OCR) |

> All OCR calls are mocked — no models load during the test run.

---

## Generate the PDF test fixture

```bash
pip install reportlab
python tests/fixtures/generate_sample_pdf.py
```
