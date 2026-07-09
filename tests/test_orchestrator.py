"""
tests/test_orchestrator.py

Tests for backend/orchestrator.py
- Uses mocked TexoService / Pix2TexService to avoid loading real models
- Verifies fallback triggers correctly when Texo returns empty/invalid output
- Verifies model_used and fallback flags in response dict
"""

import pytest
import asyncio
from unittest.mock import MagicMock, patch
from PIL import Image
import numpy as np

from backend.orchestrator import Orchestrator


def make_dummy_image() -> Image.Image:
    arr = np.full((100, 200, 3), 200, dtype=np.uint8)
    return Image.fromarray(arr, mode='RGB')


@pytest.fixture
def orchestrator():
    """Return an Orchestrator with un-initialised models (lazy load)."""
    return Orchestrator()


# ── Helpers to run async functions in pytest ──────────────────────────────────
def run(coro):
    return asyncio.get_event_loop().run_until_complete(coro)


class TestOrchestratorFallback:
    def test_texo_success_no_fallback(self, orchestrator):
        """Texo returns valid LaTeX → use Texo, no fallback."""
        orchestrator.texo_service.predict = MagicMock(return_value=r"x^2 + 1")
        orchestrator.pix2tex_service.predict = MagicMock(return_value=r"y = mx")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert result["model_used"] == "texo"
        assert result["fallback"] is False
        assert r"x^2" in result["latex"]
        orchestrator.pix2tex_service.predict.assert_not_called()

    def test_texo_empty_triggers_fallback(self, orchestrator):
        """Texo returns empty string → fallback to Pix2Tex."""
        orchestrator.texo_service.predict = MagicMock(return_value="")
        orchestrator.pix2tex_service.predict = MagicMock(return_value=r"y = mx + b")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert result["model_used"] == "pix2tex"
        assert result["fallback"] is True
        assert "y = mx" in result["latex"]

    def test_texo_single_char_triggers_fallback(self, orchestrator):
        """Texo returns a single character (too short) → fallback."""
        orchestrator.texo_service.predict = MagicMock(return_value="x")
        orchestrator.pix2tex_service.predict = MagicMock(return_value=r"\alpha + \beta")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert result["model_used"] == "pix2tex"
        assert result["fallback"] is True

    def test_texo_whitespace_only_triggers_fallback(self, orchestrator):
        """Texo returns only whitespace → fallback."""
        orchestrator.texo_service.predict = MagicMock(return_value="   ")
        orchestrator.pix2tex_service.predict = MagicMock(return_value=r"E = mc^2")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert result["model_used"] == "pix2tex"
        assert result["fallback"] is True

    def test_both_return_empty(self, orchestrator):
        """Both models fail → result is empty but no exception raised."""
        orchestrator.texo_service.predict = MagicMock(return_value="")
        orchestrator.pix2tex_service.predict = MagicMock(return_value="")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert result["model_used"] == "pix2tex"
        assert result["latex"] == ""

    def test_postprocessing_applied(self, orchestrator):
        """Verify LaTeX postprocessing (e.g. middle-dot replacement) runs."""
        orchestrator.texo_service.predict = MagicMock(return_value="a · b")
        orchestrator.pix2tex_service.predict = MagicMock(return_value="")

        result = run(orchestrator.predict_with_fallback(make_dummy_image()))

        assert "·" not in result["latex"]
        assert r"\cdots" in result["latex"]
