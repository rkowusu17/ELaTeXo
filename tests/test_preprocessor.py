"""
tests/test_preprocessor.py

Tests for backend/utils/preprocessor.py
- Verifies that preprocessing runs without error on synthetic images
- Checks output dimensions match target height
- Verifies padding is applied correctly
"""

import pytest
import numpy as np
from PIL import Image
from backend.utils.preprocessor import Preprocessor


def make_dummy_image(width: int = 200, height: int = 100, color: int = 128) -> Image.Image:
    """Helper: create a simple grayscale test image."""
    arr = np.full((height, width, 3), color, dtype=np.uint8)
    return Image.fromarray(arr, mode='RGB')


class TestPreprocessImage:
    def test_output_is_pil_image(self):
        img = make_dummy_image()
        result = Preprocessor.preprocess_image(img)
        assert isinstance(result, Image.Image)

    def test_target_height_default(self):
        img = make_dummy_image(width=300, height=50)
        result = Preprocessor.preprocess_image(img, target_height=384)
        _, h = result.size
        assert h == 384

    def test_target_height_custom(self):
        img = make_dummy_image(width=300, height=50)
        result = Preprocessor.preprocess_image(img, target_height=128)
        _, h = result.size
        assert h == 128

    def test_aspect_ratio_preserved(self):
        img = make_dummy_image(width=400, height=100)
        result = Preprocessor.preprocess_image(img, target_height=200)
        w, h = result.size
        assert h == 200
        # width should scale proportionally (400/100 * 200 = 800)
        assert w == 800

    def test_already_correct_height_unchanged(self):
        img = make_dummy_image(width=200, height=384)
        result = Preprocessor.preprocess_image(img, target_height=384)
        _, h = result.size
        assert h == 384

    def test_output_mode_is_rgb(self):
        img = make_dummy_image()
        result = Preprocessor.preprocess_image(img)
        assert result.mode == 'RGB'

    def test_white_image_does_not_crash(self):
        img = make_dummy_image(color=255)
        result = Preprocessor.preprocess_image(img)
        assert result is not None

    def test_black_image_does_not_crash(self):
        img = make_dummy_image(color=0)
        result = Preprocessor.preprocess_image(img)
        assert result is not None


class TestAddPadding:
    def test_padding_increases_size(self):
        img = make_dummy_image(width=100, height=100)
        padding = 25
        result = Preprocessor.add_padding(img, padding=padding)
        w, h = result.size
        assert w == 100 + 2 * padding
        assert h == 100 + 2 * padding

    def test_padding_fill_is_white(self):
        img = make_dummy_image(color=0)  # black image
        result = Preprocessor.add_padding(img, padding=10)
        # Top-left corner pixel should be white
        assert result.getpixel((0, 0)) == (255, 255, 255)

    def test_zero_padding_is_noop(self):
        img = make_dummy_image(width=100, height=100)
        result = Preprocessor.add_padding(img, padding=0)
        assert result.size == (100, 100)

    def test_returns_pil_image(self):
        img = make_dummy_image()
        result = Preprocessor.add_padding(img)
        assert isinstance(result, Image.Image)
