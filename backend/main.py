import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
ROOT_DIR = BACKEND_DIR.parent
for p in (str(BACKEND_DIR), str(ROOT_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from flask import Flask
from backend.app import create_app

app = Flask(__name__)
app = create_app()

if __name__ == "__main__":
    app.run()
