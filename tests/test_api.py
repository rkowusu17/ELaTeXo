"""
tests/test_api.py

Integration tests for the FastAPI /upload endpoint.
- Uses TestClient (httpx under the hood, no real server needed)
- Mocks the heavy OCR pipeline so tests run offline and fast
- Tests: happy path, non-PDF rejection, empty PDF, server error path
"""

import pytest
import io
from unittest.mock import patch, MagicMock, AsyncMock
from fastapi.testclient import TestClient
from PIL import Image
import numpy as np

from backend.main import app

client = TestClient(app)


# ── Helpers ────────────────────────────────────────────────────────────────────

def make_fake_pdf_bytes() -> bytes:
    """Minimal valid PDF bytes (won't parse as equations, but won't crash open())."""
    return (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\n"
        b"xref\n0 4\n0000000000 65535 f \n"
        b"0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n"
        b"trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n"
    )


def make_fake_image() -> Image.Image:
    arr = np.full((100, 200, 3), 200, dtype=np.uint8)
    return Image.fromarray(arr, mode="RGB")


# ── Tests ──────────────────────────────────────────────────────────────────────

class TestHealthEndpoint:
    def test_health_ok(self):
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


class TestUploadEndpoint:
    def test_rejects_non_pdf(self):
        """Non-PDF file should return HTTP 400."""
        fake_file = io.BytesIO(b"this is not a pdf")
        response = client.post(
            "/upload",
            files={"file": ("test.txt", fake_file, "text/plain")},
        )
        assert response.status_code == 400
        assert "PDF" in response.json()["detail"]

    @patch("backend.main.pdf_processor")
    @patch("backend.main.orchestrator")
    def test_happy_path_no_equations(self, mock_orch, mock_pdf):
        """PDF with no detected equations → returns empty document scaffold."""
        mock_pdf.extract_equation_images.return_value = []  # no equations found

        fake_pdf = io.BytesIO(make_fake_pdf_bytes())
        response = client.post(
            "/upload",
            files={"file": ("sample.pdf", fake_pdf, "application/pdf")},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "Success"
        assert body["filename"] == "sample.pdf"
        assert r"\documentclass" in body["latex"]
        assert r"\end{document}" in body["latex"]

    @patch("backend.main.pdf_processor")
    @patch("backend.main.orchestrator")
    def test_happy_path_with_equations(self, mock_orch, mock_pdf):
        """PDF with one detected equation → LaTeX in response."""
        img = make_fake_image()
        mock_pdf.extract_equation_images.return_value = [
            (img, False, "Page 1: x = 1...")
        ]
        mock_orch.predict_with_fallback = AsyncMock(return_value={
            "latex": r"x = 1",
            "model_used": "texo",
            "fallback": False,
        })

        fake_pdf = io.BytesIO(make_fake_pdf_bytes())
        response = client.post(
            "/upload",
            files={"file": ("math.pdf", fake_pdf, "application/pdf")},
        )
        assert response.status_code == 200
        body = response.json()
        assert r"x = 1" in body["latex"]
        assert "texo" in body["latex"]  # model comment is embedded

    @patch("backend.main.pdf_processor")
    @patch("backend.main.orchestrator")
    def test_multiline_equation_wrapped_in_align(self, mock_orch, mock_pdf):
        """Multi-line equation is wrapped in align* environment."""
        img = make_fake_image()
        mock_pdf.extract_equation_images.return_value = [
            (img, True, "Page 1: align block...")
        ]
        mock_orch.predict_with_fallback = AsyncMock(return_value={
            "latex": r"a &= b \\ c &= d",
            "model_used": "texo",
            "fallback": False,
        })

        fake_pdf = io.BytesIO(make_fake_pdf_bytes())
        response = client.post(
            "/upload",
            files={"file": ("multi.pdf", fake_pdf, "application/pdf")},
        )
        assert response.status_code == 200
        assert r"\begin{align*}" in response.json()["latex"]
        assert r"\end{align*}" in response.json()["latex"]

    @patch("backend.main.pdf_processor")
    def test_server_error_returns_500(self, mock_pdf):
        """If processing raises an exception, the API returns HTTP 500."""
        mock_pdf.extract_equation_images.side_effect = RuntimeError("boom")

        fake_pdf = io.BytesIO(make_fake_pdf_bytes())
        response = client.post(
            "/upload",
            files={"file": ("bad.pdf", fake_pdf, "application/pdf")},
        )
        assert response.status_code == 500
        assert "boom" in response.json()["detail"]

    @patch("backend.main.pdf_processor")
    @patch("backend.main.orchestrator")
    def test_output_tex_file_created(self, mock_orch, mock_pdf, tmp_path, monkeypatch):
        """Ensure output.tex is saved to disk after a successful upload."""
        import backend.main as main_module
        monkeypatch.setattr(main_module, "OUTPUT_DIR", str(tmp_path))

        img = make_fake_image()
        mock_pdf.extract_equation_images.return_value = [(img, False, "Page 1: x...")]
        mock_orch.predict_with_fallback = AsyncMock(return_value={
            "latex": r"x^2",
            "model_used": "pix2tex",
            "fallback": True,
        })

        fake_pdf = io.BytesIO(make_fake_pdf_bytes())
        response = client.post(
            "/upload",
            files={"file": ("out.pdf", fake_pdf, "application/pdf")},
        )
        assert response.status_code == 200
        output_file = tmp_path / "output.tex"
        assert output_file.exists()
        content = output_file.read_text(encoding="utf-8")
        assert r"\documentclass" in content
