import pdfplumber
import numpy as np
from PIL import Image, ImageOps
from dataclasses import dataclass, field
from typing import List, Tuple, Optional
from statistics import median, mean
from backend.utils.preprocessor import Preprocessor
import logging

logger = logging.getLogger("PDFProcessor")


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

    Math detection mirrors the approach validated in the project-h/Finals
    scripts (correct_rec.py / math_ocr_all.py): keyword counting + font-size
    guard + vertical-median bounding box.
    """

    def __init__(
        self,
        resolution: int = 600,
        padding: int = 25,
        math_line_height_factor: float = 0.8,
        line_merge_threshold: float = 0.7,
        font_size_threshold: float = 10,
    ):
        self.RESOLUTION = resolution
        self.PADDING = padding
        self.MATH_LINE_HEIGHT_FACTOR = math_line_height_factor
        self.LINE_MERGE_THRESHOLD = line_merge_threshold
        self.FONT_SIZE_THRESHOLD = font_size_threshold

        # Keywords from original Finals scripts — tuned for STEM PDFs
        self.math_keywords = [
            '=', '+', '-', '*', '/', '^', '_',
            '∑', '√', '(', ')',
            'lim', 'cos', 'sin', 'log', 'exp',
            'α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'σ', 'ω', 'ℓ',
            '\\',
        ]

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
                chars = self._valid_chars(page.chars)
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

            if not self._is_math_line(line_text):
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
                    pending_math.append({"line": line_text, "chars": line_chars})
                    continue
                else:
                    flush_math_block()

            pending_math.append({"line": line_text, "chars": line_chars})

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
            all_chars = [c for entry in block for c in entry["chars"]]
            x0, top, x1, bottom = self._calculate_bounds(
                all_chars, page.width, page.height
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

    def _is_math_line(self, line: str) -> bool:
        """Return True when the line contains ≥2 math keywords."""
        return sum(kw in line for kw in self.math_keywords) >= 2

    def _valid_chars(self, chars: List[dict]) -> List[dict]:
        """Keep only characters that have usable size and position data."""
        return [
            c for c in chars
            if isinstance(c.get("size"), (int, float))
            and all(k in c for k in ("x0", "x1", "top", "bottom"))
        ]

    def _calculate_bounds(
        self,
        all_chars: List[dict],
        page_width: float,
        page_height: float,
    ) -> Tuple[float, float, float, float]:
        """
        Compute a tight bounding box for a list of characters.
        Horizontal padding: 10 % of width (min 20 pt).
        Vertical extent: ±1.5× median font size around the median centre.
        """
        sizes = [c["size"] for c in all_chars if isinstance(c.get("size"), (int, float))]
        avg_size = median(sizes) if sizes else self.FONT_SIZE_THRESHOLD

        # Horizontal
        cx0 = min(c["x0"] for c in all_chars)
        cx1 = max(c["x1"] for c in all_chars)
        h_pad = max(20, int(0.10 * (cx1 - cx0)))
        x0 = max(cx0 - h_pad, 0)
        x1 = min(cx1 + h_pad, page_width)

        # Vertical (median-centre approach — robust to superscripts/subscripts)
        centres = [(c["top"] + c["bottom"]) / 2 for c in all_chars]
        median_centre = np.median(centres)
        v_span = avg_size * self.MATH_LINE_HEIGHT_FACTOR
        top = max(median_centre - v_span, 0)
        bottom = min(median_centre + v_span, page_height)

        return x0, top, x1, bottom
