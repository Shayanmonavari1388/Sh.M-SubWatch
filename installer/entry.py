"""Frozen-app entry point: GUI by default, CLI when arguments are given."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src"))
if len(sys.argv) > 1:
    from subwatch.cli import main
else:
    from subwatch.gui import main
if __name__ == "__main__":
    raise SystemExit(main())
