"""Frozen-app entry point (absolute import for PyInstaller)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src"))
from subwatch.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
