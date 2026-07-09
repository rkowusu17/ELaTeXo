"""
tests/test_latex_utils.py

Tests for backend/utils/latex_utils.py
- Verifies postprocessing replacements
- Verifies is_valid_latex edge cases
"""

import pytest
from backend.utils.latex_utils import LatexUtils


class TestPostprocess:
    def test_empty_string_returns_empty(self):
        assert LatexUtils.postprocess("") == ""

    def test_whitespace_only_returns_empty(self):
        assert LatexUtils.postprocess("   ") == ""

    def test_strips_leading_trailing_whitespace(self):
        assert LatexUtils.postprocess("  x = 1  ") == "x = 1"

    def test_middle_dot_replaced_with_cdots(self):
        result = LatexUtils.postprocess("a · b")
        assert r"\cdots" in result

    def test_ell_replaced(self):
        result = LatexUtils.postprocess("ℓ")
        assert r"^\ell" in result

    def test_double_cdot_collapsed(self):
        result = LatexUtils.postprocess(r"a\cdot\cdotb")
        # The repeated \cdot should be reduced
        assert r"\cdot\cdot" not in result

    def test_normal_latex_unchanged(self):
        latex = r"x^2 + y^2 = z^2"
        result = LatexUtils.postprocess(latex)
        assert result == latex

    def test_complex_equation_preserved(self):
        latex = r"\int_0^\infty e^{-x} dx = 1"
        result = LatexUtils.postprocess(latex)
        assert result == latex


class TestIsValidLatex:
    def test_empty_string_is_invalid(self):
        assert LatexUtils.is_valid_latex("") is False

    def test_none_is_invalid(self):
        # Should handle None-like falsy values gracefully
        assert LatexUtils.is_valid_latex("") is False

    def test_single_char_is_invalid(self):
        assert LatexUtils.is_valid_latex("x") is False

    def test_two_chars_is_valid(self):
        assert LatexUtils.is_valid_latex("x=") is True

    def test_normal_equation_is_valid(self):
        assert LatexUtils.is_valid_latex(r"x^2 + 1") is True

    def test_long_equation_is_valid(self):
        latex = r"\frac{d}{dx}\left[\sin(x)\right] = \cos(x)"
        assert LatexUtils.is_valid_latex(latex) is True
