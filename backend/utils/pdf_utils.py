import re
import pdfplumber
import numpy as np
from PIL import Image, ImageOps
from dataclasses import dataclass, field
from typing import List, Tuple, Optional
from statistics import median, mean
from backend.utils.preprocessor import Preprocessor
import logging

logger = logging.getLogger("PDFProcessor")

# ── Math-line detection ──────────────────────────────────────────────────────
# Symbols that only ever occur in LaTeX/math notation, never in plain English
# prose — these force a math classification regardless of how much prose
# surrounds them.
_VERY_STRONG_MATH_SYMBOLS = set('∑√≤≥≠±∫∏∞\\')
_GREEK_LETTERS = set('αβγδεθλμπσφψωℓΓΔΘΛΣΦΨΩ')
# '=' is common in genuine math-only lines ("x = 5 + 3") but just as common
# in ordinary sentences describing a result ("Since a = b, both terms
# cancel..."). One occurrence isn't enough evidence on its own — see the
# prose-word check in is_math_line, which is what actually decides whether a
# lone '=' means "this whole line is an equation" or "this is a sentence
# that happens to mention one".
_WEAK_MATH_SYMBOLS = set('=')
_FUNCTION_WORDS = ('lim', 'cos', 'sin', 'tan', 'cot', 'sec', 'csc', 'log', 'exp', 'ln')
_FUNC_RE = re.compile(r'\b(?:' + '|'.join(_FUNCTION_WORDS) + r')\b', re.IGNORECASE)

# A "+-*/^" counts as an algebraic operator only when it touches a digit on
# at least one side, or is padded by whitespace on both sides — this is what
# distinguishes "y - 2" / "c^2" from letter-operator-letter runs that occur
# in ordinary hyphenated words, e.g. "multi-line" reads as "i-l" and would
# otherwise trip a naive substring check.
_OPERATOR_RE = re.compile(r'\d\s*[+\-*/^]\s*\S|\S\s*[+\-*/^]\s*\d|\s[+\-*/^]\s')

# A line with 4+ real English words (letters-only, 3+ chars, punctuation
# stripped) reads as a sentence, not an equation — real equation lines are
# almost entirely single-letter variables, digits, and symbols. This is what
# stops a whole paragraph from being swallowed into one "equation" crop just
# because it happens to contain a single inline "=" or "-".
_PROSE_WORD_MIN_COUNT = 4


# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

@dataclass
class TextSegment:
    """A run of plain prose text extracted directly by pdfplumber."""
    page: int
    text: str                    # Raw text of the line(s)


@dataclass
class EquationSegment:
    """A math equation cropped from the PDF page, ready for OCR."""
    page: int
    image: Image.Image           # Preprocessed crop
    is_multi_line: bool
    source_text: str             # Raw text that triggered the detection (debug)


# A document segment is either plain text or an equation image
DocumentSegment = TextSegment | EquationSegment


# ---------------------------------------------------------------------------
# PDFProcessor
# ---------------------------------------------------------------------------

class PDFProcessor:
    """
    Reads a PDF page-by-page and emits an ordered list of DocumentSegments:
      - TextSegment  for every non-math line (printed verbatim in the .tex)
      - EquationSegment for every detected math block (sent to OCR)

    Math detection: unambiguous symbol/function/Greek-letter check, or ≥2
    algebraic-looking operators, plus a font-size guard. Bounding boxes are
    the union of each line's own robust vertical extent (see calculate_bounds).
    """

    def __init__(
        self,
        resolution: int = 200,
        padding: int = 25,
        math_line_height_factor: float = 0.8,
        line_merge_threshold: float = 0.7,
        font_size_threshold: float = 10,
    ):
        # Preprocessor.preprocess_image() downsizes every crop to 384px
        # tall regardless of source resolution, so rendering PDF crops at a
        # high DPI just burns memory that gets thrown away immediately —
        # and memory scales with the *square* of DPI. 200 DPI still gives
        # a ~0.5in-tall equation crop 100px+ of source detail (comfortably
        # above what a 384px final target needs) at a fraction of the
        # memory of the old 600 DPI default (9x less per crop).
        self.RESOLUTION = resolution
        self.PADDING = padding
        self.MATH_LINE_HEIGHT_FACTOR = math_line_height_factor
        self.LINE_MERGE_THRESHOLD = line_merge_threshold
        self.FONT_SIZE_THRESHOLD = font_size_threshold

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def extract_document(self, pdf_path: str) -> List[DocumentSegment]:
        """
        Main entry point.  Returns a list of DocumentSegments in reading order.
        Each page contributes:
          1. TextSegments for non-math lines.
          2. EquationSegments for detected math blocks (interleaved at the
             position where the equations appear in the text flow).
        """
        segments: List[DocumentSegment] = []

        with pdfplumber.open(pdf_path) as pdf:
            for page_idx, page in enumerate(pdf.pages):
                page_num = page_idx + 1
                chars = self.get_valid_chars(page.chars)
                page_segments = self._process_page(page, page_num, chars)
                segments.extend(page_segments)

        return segments

    # Legacy shim — keeps backward compatibility with main.py /upload route
    def extract_equation_images(
        self, pdf_path: str
    ) -> List[Tuple[Image.Image, bool, str]]:
        """
        Returns only equation images (legacy format used by the orchestrator).
        Shape: [(image, is_multi_line, debug_label), ...]
        """
        results = []
        for seg in self.extract_document(pdf_path):
            if isinstance(seg, EquationSegment):
                results.append((seg.image, seg.is_multi_line, seg.source_text))
        return results

    # ------------------------------------------------------------------
    # Per-page processing
    # ------------------------------------------------------------------

    def _process_page(
        self,
        page,
        page_num: int,
        chars: List[dict],
    ) -> List[DocumentSegment]:
        """
        Walk through every line on the page.
        - Non-math lines  → TextSegment
        - Math block(s)   → EquationSegment
        Math blocks are built by merging consecutive math lines that sit
        close together vertically.
        """
        segments: List[DocumentSegment] = []

        # Track which line indices belong to an ongoing math block
        pending_math: List[dict] = []   # list of {'line': str, 'chars': [...]}

        def flush_math_block():
            """Convert the accumulated math block into an EquationSegment."""
            if not pending_math:
                return
            seg = self._build_equation_segment(page, page_num, pending_math)
            if seg:
                segments.append(seg)
            pending_math.clear()

        # Use extract_text_lines to get positional info for each line
        lines = page.extract_text_lines()
        
        for line_obj in lines:
            line_text = line_obj["text"].strip()
            if not line_text:
                continue

            if not self.is_math_line(line_text):
                # Plain text — flush any pending math block first
                flush_math_block()
                segments.append(TextSegment(page=page_num, text=line_text))
                continue

            # ---- math line ----
            # Filter chars that sit within the vertical bounds of this line
            line_chars = [
                c for c in chars 
                if c["top"] >= (line_obj["top"] - 1) 
                and c["bottom"] <= (line_obj["bottom"] + 1)
            ]
            
            if not line_chars:
                flush_math_block()
                segments.append(TextSegment(page=page_num, text=line_text))
                continue

            # A prose label sharing the physical line with its equation
            # (e.g. "Euler's identity: e^(i*pi) + 1 = 0") is out of
            # distribution for the OCR model as a single crop — split it
            # so the label is emitted as plain text and only the equation
            # portion gets cropped and sent to OCR.
            label, line_chars, line_text, min_x0 = self._split_label_prefix(line_text, line_chars)
            if label:
                flush_math_block()
                segments.append(TextSegment(page=page_num, text=label))

            avg_size = mean(c["size"] for c in line_chars)
            if avg_size < self.FONT_SIZE_THRESHOLD:
                flush_math_block()
                segments.append(TextSegment(page=page_num, text=line_text))
                continue

            # Decide whether to merge with the current pending block
            if pending_math:
                last_bottom = max(c["bottom"] for c in pending_math[-1]["chars"])
                current_top = min(c["top"] for c in line_chars)
                # If vertical gap is within threshold, bind them together
                if (current_top - last_bottom) <= (avg_size * self.LINE_MERGE_THRESHOLD):
                    pending_math.append({"line": line_text, "chars": line_chars, "min_x0": min_x0})
                    continue
                else:
                    flush_math_block()

            pending_math.append({"line": line_text, "chars": line_chars, "min_x0": min_x0})

        # Flush anything remaining
        flush_math_block()

        return segments

    # ------------------------------------------------------------------
    # Equation image builder
    # ------------------------------------------------------------------

    def _build_equation_segment(
        self,
        page,
        page_num: int,
        block: List[dict],
    ) -> Optional[EquationSegment]:
        """
        Crop the equation region from the page, preprocess, and return an
        EquationSegment.  Returns None if the crop fails.
        """
        try:
            x0, top, x1, bottom = self.calculate_bounds(
                block, page.width, page.height
            )

            # Bounds sanity check
            if x0 >= x1 or top >= bottom:
                logger.warning(f"Page {page_num}: invalid crop box {(x0, top, x1, bottom)}, skipping.")
                return None

            cropped_region = page.crop((x0, top, x1, bottom))
            raw_image = cropped_region.to_image(resolution=self.RESOLUTION).original
            padded = Preprocessor.add_padding(raw_image, padding=self.PADDING)
            processed = Preprocessor.preprocess_image(padded)

            is_multi = len(block) > 1
            source_text = " | ".join(entry["line"] for entry in block)[:80]
            label = f"Page {page_num}: {source_text}"

            logger.info(f"{'Multi' if is_multi else 'Single'}-line equation on {label}")
            
            # --- DEBUG: Save crop to disk for user inspection ---
            import os
            import time
            debug_dir = os.path.join(os.path.dirname(__file__), "..", "..", "outputs", "images")
            os.makedirs(debug_dir, exist_ok=True)
            # Create a safe filename fragment
            safe_label = "".join([c if c.isalnum() else "_" for c in source_text[:20]])
            timestamp = int(time.time() * 1000)
            filename = f"page_{page_num}_{'multi' if is_multi else 'single'}_{safe_label}_{timestamp}.png"
            processed.save(os.path.join(debug_dir, filename))
            # ----------------------------------------------------

            return EquationSegment(
                page=page_num,
                image=processed,
                is_multi_line=is_multi,
                source_text=label,
            )

        except Exception as e:
            logger.error(f"Page {page_num}: equation extraction failed — {e}")
            return None

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _split_label_prefix(
        self, line_text: str, line_chars: List[dict]
    ) -> Tuple[Optional[str], List[dict], str, Optional[float]]:
        """
        Detect a "<prose label>: <equation>" pattern on one physical line
        (e.g. "Euler's identity: e^(i*pi) + 1 = 0") and split it in two.

        Returns (label, chars, text, min_x0). If the line doesn't match
        the pattern, label and min_x0 are None and chars/text are returned
        unchanged. If it does, label is the prose prefix (for its own
        TextSegment), chars/text are narrowed to just the equation portion
        — geometry-based (character x-position), not string slicing, so
        word spacing in the label is preserved and the equation crop is
        tight — and min_x0 is the colon's right edge: a hard left boundary
        that calculate_bounds must not pad past, since the label sits
        immediately adjacent with no gap to absorb padding into.
        """
        if ":" not in line_text:
            return None, line_chars, line_text, None

        prefix_text, _, suffix_text = line_text.partition(":")
        prefix_text = (prefix_text + ":").strip()
        suffix_text = suffix_text.strip()

        if not suffix_text:
            return None, line_chars, line_text, None
        # Only split when the shape is unambiguous: prefix reads as prose,
        # suffix reads as math. Ratio-style math ("a : b = c") won't match
        # since the prefix itself would pass is_math_line and get rejected.
        if self.is_math_line(prefix_text) or not self.is_math_line(suffix_text):
            return None, line_chars, line_text, None

        colon_chars = [c for c in line_chars if c.get("text") == ":"]
        if not colon_chars:
            return None, line_chars, line_text, None
        colon = min(colon_chars, key=lambda c: c["x0"])
        suffix_chars = [c for c in line_chars if c["x0"] > colon["x1"]]
        if not suffix_chars:
            return None, line_chars, line_text, None

        return prefix_text, suffix_chars, suffix_text, colon["x1"]

    def is_math_line(self, line: str) -> bool:
        """
        A line counts as math if it has a LaTeX-exclusive symbol (∫, a Greek
        letter, a backslash, ...) or a recognizable function name (sin, log,
        lim, ...) — those never occur in plain prose, so they always win.

        Otherwise (a line '=' or algebraic-looking operators), a line with
        4+ real English words is a sentence that merely mentions some math,
        not a math line itself, and is rejected — this is what stops an
        entire prose paragraph from being swallowed into one "equation" crop
        just because it contains a single inline "=" (e.g. "Since a = b,
        both terms cancel and the result follows directly from the
        theorem.").

        "Algebraic-looking" means the operator touches a digit on at least
        one side, or is padded by whitespace — this is what keeps ordinary
        hyphenated words and parenthetical asides (e.g. "Equation 3
        (multi-line):", which naively contains '(', ')' and the '-' in
        "multi-line") from being misread as math and dragged into an
        equation crop.
        """
        if not line:
            return False
        if any((ch in _VERY_STRONG_MATH_SYMBOLS) or (ch in _GREEK_LETTERS) for ch in line):
            return True
        if _FUNC_RE.search(line):
            return True

        if self._prose_word_count(line) >= _PROSE_WORD_MIN_COUNT:
            return False

        if any(ch in _WEAK_MATH_SYMBOLS for ch in line):
            return True
        return len(_OPERATOR_RE.findall(line)) >= 2

    @staticmethod
    def _prose_word_count(line: str) -> int:
        """Count tokens that read as real English words: letters-only,
        3+ characters, after stripping surrounding punctuation. A bare
        variable name like "b," or "x" doesn't count; "theorem." does."""
        count = 0
        for token in line.split():
            word = token.strip(".,;:!?()[]{}\"'")
            if len(word) >= 3 and word.isalpha():
                count += 1
        return count

    def get_valid_chars(self, chars: List[dict]) -> List[dict]:
        """Keep only characters that have usable size and position data."""
        return [
            c for c in chars
            if isinstance(c.get("size"), (int, float))
            and all(k in c for k in ("x0", "x1", "top", "bottom"))
        ]

    def calculate_bounds(
        self,
        block: List[dict],
        page_width: float,
        page_height: float,
    ) -> Tuple[float, float, float, float]:
        """
        Compute a bounding box that encloses every line in the block.

        Horizontal: min/max char edges across the whole block, padded 10% of
        width (min 20pt) — a multi-line equation can be wider than any single
        line (e.g. an aligned system), so the union across all lines is right.

        Vertical: each line gets its own extent first — median centre of
        that line's characters, ± a font-size-scaled span, which stays
        robust to sub/superscript outliers within that one line — and the
        box is the union of every line's extent. This replaced a version
        that computed one character-count-weighted median across every char
        in the block combined: on a multi-line block that biased the box
        toward whichever line had the most characters and clipped every
        other line to nothing.
        """
        all_chars = [c for entry in block for c in entry["chars"]]
        if not all_chars:
            raise ValueError("calculate_bounds: block contains no characters")

        # Horizontal — union across the whole block
        cx0 = min(c["x0"] for c in all_chars)
        cx1 = max(c["x1"] for c in all_chars)
        h_pad = max(20, int(0.10 * (cx1 - cx0)))
        x0 = max(cx0 - h_pad, 0)
        x1 = min(cx1 + h_pad, page_width)

        # A line that was split off from a same-line prose label (see
        # _split_label_prefix) carries a hard left boundary — the label
        # sits immediately adjacent with no gap, so padding must not cross
        # back past it or the crop bleeds label text into the equation.
        min_x0_hints = [entry["min_x0"] for entry in block if entry.get("min_x0") is not None]
        if min_x0_hints:
            x0 = max(x0, max(min_x0_hints))

        # Vertical — union of each line's own robust extent
        line_tops: List[float] = []
        line_bottoms: List[float] = []
        for entry in block:
            line_chars = entry["chars"]
            if not line_chars:
                continue
            sizes = [c["size"] for c in line_chars if isinstance(c.get("size"), (int, float))]
            line_size = median(sizes) if sizes else self.FONT_SIZE_THRESHOLD
            centres = [(c["top"] + c["bottom"]) / 2 for c in line_chars]
            line_centre = np.median(centres)
            v_span = line_size * self.MATH_LINE_HEIGHT_FACTOR
            line_tops.append(line_centre - v_span)
            line_bottoms.append(line_centre + v_span)

        top = max(min(line_tops), 0)
        bottom = min(max(line_bottoms), page_height)

        return x0, top, x1, bottom
