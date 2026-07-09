"""
tests/conftest.py

Shared pytest configuration:
- Adds the project root to sys.path so `backend.*` imports resolve correctly
  regardless of how pytest is invoked.
- Defines common fixtures reused across test modules.
"""

import sys
import os

# Ensure the project root is on the path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
