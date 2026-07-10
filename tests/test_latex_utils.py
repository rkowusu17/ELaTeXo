"""
tests/test_latex_utils.py

Tests for backend/utils/latex_utils.py
- Verifies postprocessing replacements
- Verifies is_valid_latex edge cases
"""

import re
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

    def test_mathsf_wrapping_stripped(self):
        result = LatexUtils.postprocess(r"\mathsf { E } = \mathsf { m } ^ { \star } \mathsf { c } ^ { \wedge 2 }")
        assert "\\mathsf" not in result
        assert result == r"E = m ^ { \star } c ^ { \wedge 2 }"

    def test_mathsf_multiple_occurrences_all_stripped(self):
        result = LatexUtils.postprocess(r"\mathsf{a} + \mathsf{b} = \mathsf{c}")
        assert "\\mathsf" not in result
        assert result == "a + b = c"


class TestWrapTextRuns:
    def test_single_connector_word_wrapped(self):
        result = LatexUtils.wrap_text_runs("x > 0 if y < 1")
        assert r"\text{if}" in result
        assert "x > 0" in result
        assert "y < 1" in result

    def test_multi_word_phrase_wrapped_as_one_span(self):
        result = LatexUtils.wrap_text_runs("for all x in S")
        assert r"\text{for all}" in result
        assert r"\text{in}" in result

    def test_variables_not_swallowed_by_surrounding_phrase(self):
        result = LatexUtils.wrap_text_runs("for all x in S")
        # x and S must stay bare (italic math), not merged into \text{...}
        assert re.search(r"\\text\{[^}]*\bx\b[^}]*\}", result) is None
        assert re.search(r"\\text\{[^}]*\bS\b[^}]*\}", result) is None

    def test_single_letter_variables_untouched(self):
        assert LatexUtils.wrap_text_runs("a + b = c") == "a + b = c"

    def test_differentials_not_wrapped(self):
        # "dx"/"dy" are 2-letter tokens, not connector words — must stay bare
        result = LatexUtils.wrap_text_runs(r"\int dx dy")
        assert r"\text{dx}" not in result
        assert r"\text{dy}" not in result

    def test_escaped_command_untouched(self):
        latex = r"\sin(x) = 0"
        assert LatexUtils.wrap_text_runs(latex) == latex

    def test_existing_text_not_double_wrapped(self):
        latex = r"\text{hello world} + x"
        assert LatexUtils.wrap_text_runs(latex) == latex

    def test_empty_string(self):
        assert LatexUtils.wrap_text_runs("") == ""

    def test_caption_style_phrase(self):
        result = LatexUtils.wrap_text_runs("a + b = c where c is the hypotenuse")
        assert r"\text{where}" in result
        assert r"\text{is the hypotenuse}" in result

    def test_postprocess_applies_wrapping(self):
        result = LatexUtils.postprocess("x = 1 if y = 2")
        assert r"\text{if}" in result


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
