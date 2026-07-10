"""
tests/test_pdf_processor.py

Tests for backend/utils/pdf_utils.py
- Math detection heuristics (is_math_line)
- Character filtering (get_valid_chars)
- Line grouping / block merging (group_math_lines)
- Bounding box math (calculate_bounds)
- Full pipeline tested with a real PDF via the fixture helper
"""

import pytest
import numpy as np
from PIL import Image
from unittest.mock import MagicMock, patch
from backend.utils.pdf_utils import PDFProcessor


@pytest.fixture
def processor():
    return PDFProcessor()


# ── is_math_line ──────────────────────────────────────────────────────────────

class TestIsMathLine:
    def test_equation_detected(self, processor):
        assert processor.is_math_line("x = 5 + 3") is True

    def test_integral_detected(self, processor):
        assert processor.is_math_line("∫ f(x) dx = 1") is True

    def test_plain_text_rejected(self, processor):
        assert processor.is_math_line("Hello world this is plain text") is False

    def test_single_symbol_not_enough(self, processor):
        assert processor.is_math_line("value = something") is True  # has = and nothing else
        # only one keyword, should be False
        assert processor.is_math_line("just equals") is False

    def test_empty_string(self, processor):
        assert processor.is_math_line("") is False

    def test_prose_sentence_with_inline_equals_rejected(self, processor):
        # A real sentence that happens to mention an equality shouldn't be
        # swallowed whole into an equation crop just because of one '='.
        line = "Since a = b, both terms cancel and the result follows directly from the theorem."
        assert processor.is_math_line(line) is False

    def test_prose_sentence_with_padded_hyphens_rejected(self, processor):
        line = "This experiment shows that temperature and pressure - two independent variables - both affect volume."
        assert processor.is_math_line(line) is False

    def test_short_equals_line_still_detected(self, processor):
        # Too few real words to read as a sentence -> still math.
        assert processor.is_math_line("f(1) = 2") is True

    def test_multiple_operators(self, processor):
        assert processor.is_math_line("a + b - c * d = 0") is True


# ── get_valid_chars ───────────────────────────────────────────────────────────

class TestGetValidChars:
    def _make_char(self, **overrides):
        base = {"text": "x", "size": 12.0, "x0": 10, "x1": 20, "top": 5, "bottom": 17}
        base.update(overrides)
        return base

    def test_valid_char_passes(self, processor):
        chars = [self._make_char()]
        assert len(processor.get_valid_chars(chars)) == 1

    def test_missing_size_filtered(self, processor):
        chars = [self._make_char(size=None)]
        assert processor.get_valid_chars(chars) == []

    def test_missing_x0_filtered(self, processor):
        c = self._make_char()
        del c["x0"]
        assert processor.get_valid_chars([c]) == []

    def test_missing_top_filtered(self, processor):
        c = self._make_char()
        del c["top"]
        assert processor.get_valid_chars([c]) == []

    def test_string_size_filtered(self, processor):
        chars = [self._make_char(size="big")]
        assert processor.get_valid_chars(chars) == []

    def test_mixed_valid_invalid(self, processor):
        chars = [self._make_char(), self._make_char(size=None)]
        assert len(processor.get_valid_chars(chars)) == 1


# ── calculate_bounds ──────────────────────────────────────────────────────────

class TestCalculateBounds:
    def _char(self, x0, x1, top, bottom, size=12.0):
        return {"x0": x0, "x1": x1, "top": top, "bottom": bottom, "size": size, "text": "x"}

    def test_basic_bounds(self, processor):
        chars = [self._char(50, 150, 100, 120)]
        block = [{"line": "x", "chars": chars}]
        x0, top, x1, bottom = processor.calculate_bounds(block, page_width=612, page_height=792)
        assert x0 >= 0
        assert x1 <= 612
        assert top >= 0
        assert bottom <= 792

    def test_bounds_clamped_to_page(self, processor):
        # Chars right at page edges
        chars = [self._char(0, 612, 0, 792)]
        block = [{"line": "x", "chars": chars}]
        x0, top, x1, bottom = processor.calculate_bounds(block, page_width=612, page_height=792)
        assert x0 >= 0
        assert x1 <= 612
        assert top >= 0
        assert bottom <= 792

    def test_raises_on_empty_chars(self, processor):
        with pytest.raises((ValueError, Exception)):
            block = [{"line": "x", "chars": []}]
            processor.calculate_bounds(block, page_width=612, page_height=792)

    def test_multiline_block_format(self, processor):
        """Block format: list-of-dicts, each with 'chars' key."""
        block = [
            {"line": "a = b", "chars": [self._char(50, 150, 100, 120)]},
            {"line": "c = d", "chars": [self._char(50, 200, 130, 150)]},
        ]
        # calculate_bounds expects a list of dicts with 'chars'
        x0, top, x1, bottom = processor.calculate_bounds(block, page_width=612, page_height=792)
        assert x1 > x0
        assert bottom > top


# ── Real-PDF smoke test (skipped if fixture PDF missing) ─────────────────────

import os

SAMPLE_PDF = os.path.join(os.path.dirname(__file__), "fixtures", "sample_math.pdf")

@pytest.mark.skipif(not os.path.exists(SAMPLE_PDF), reason="sample_math.pdf fixture not present")
class TestPDFExtraction:
    def test_returns_list(self, processor):
        results = processor.extract_equation_images(SAMPLE_PDF)
        assert isinstance(results, list)

    def test_each_item_is_tuple_of_three(self, processor):
        results = processor.extract_equation_images(SAMPLE_PDF)
        for item in results:
            assert len(item) == 3
            img, is_multi, debug = item
            assert isinstance(img, Image.Image)
            assert isinstance(is_multi, bool)
            assert isinstance(debug, str)

    def test_images_have_correct_height(self, processor):
        results = processor.extract_equation_images(SAMPLE_PDF)
        for img, _, _ in results:
            _, h = img.size
            assert h == 384  # default target height
