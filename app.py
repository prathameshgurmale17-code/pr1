"""Backward-compatible entry point. Use run.py for new setup instructions."""
from flask import Flask
from backend.app import create_app
from backend.cli import main

app = create_app()


if __name__ == "__main__":
    main(app)
