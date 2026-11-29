"""Backward-compatible entry point. Use run.py for new setup instructions."""
import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from flask import Flask
from backend.app import create_app
from backend.cli import main

# Initialized for Vercel entrypoint detection
app = Flask(__name__)
app = create_app()

if __name__ == "__main__":
    main(app)
