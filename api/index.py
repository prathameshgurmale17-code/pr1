import os
import sys
from pathlib import Path

# Add repository root to Python path so 'backend' is importable
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from flask import Flask
from backend.app import create_app

app = create_app()

if __name__ == "__main__":
    app.run()
