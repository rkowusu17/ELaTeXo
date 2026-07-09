"""
tests/fixtures/generate_sample_pdf.py

Run this script ONCE to create `sample_math.pdf` in this directory.
It uses reportlab to generate a simple PDF with a few math-like lines
that the PDFProcessor's heuristics will detect as equations.

Requirements:
    pip install reportlab

Usage:
    python tests/fixtures/generate_sample_pdf.py
"""

import os

OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "sample_math.pdf")


def generate():
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas
    except ImportError:
        print("reportlab is not installed. Run: pip install reportlab")
        return

    c = canvas.Canvas(OUTPUT_PATH, pagesize=A4)
    width, height = A4

    c.setFont("Helvetica", 14)
    c.drawString(72, height - 72, "LaTeX OCR Test Document")

    c.setFont("Helvetica", 12)
    lines = [
        "This document contains mathematical equations for testing.",
        "",
        "Equation 1:",
        "x = 5 + 3 * (y - 2)",
        "",
        "Equation 2:",
        "E = m * c^2",
        "",
        "Equation 3 (multi-line):",
        "a + b = c",
        "c - b = a",
        "",
        "Euler's identity: e^(i * pi) + 1 = 0",
    ]

    y = height - 120
    for line in lines:
        c.drawString(72, y, line)
        y -= 20

    c.save()
    print(f"Generated: {OUTPUT_PATH}")


if __name__ == "__main__":
    generate()
