import logging
from pathlib import Path

from flask import Flask, jsonify, send_from_directory

from .api import register_blueprints
from .config import load_config
from .db import close_db, init_db
from .security import register_security


def create_app(test_config=None):
    dist_dir = Path(__file__).resolve().parents[2] / "frontend" / "dist"
    app = Flask(__name__, static_folder=str(dist_dir) if dist_dir.exists() else None)
    app.logger.setLevel(logging.INFO)
    app.config.from_mapping(load_config())
    if test_config:
        app.config.update(test_config)

    register_security(app)
    app.teardown_appcontext(close_db)
    register_blueprints(app)

    @app.get("/api/health")
    def health():
        from .db import get_db
        try:
            get_db().execute("SELECT 1").fetchone()
            return jsonify({"status": "ok", "database": "connected"})
        except Exception:
            app.logger.exception("Database health check failed.")
            return jsonify({"status": "error", "database": "unavailable"}), 503

    @app.errorhandler(413)
    def request_too_large(_error):
        return {"error": "Request exceeds the upload size limit."}, 413

    if dist_dir.exists():
        @app.route("/", defaults={"path": ""})
        @app.route("/<path:path>")
        def serve_frontend(path):
            if path and (dist_dir / path).exists():
                return send_from_directory(dist_dir, path)
            return send_from_directory(dist_dir, "index.html")

    return app


# Module-level instance for WSGI / Vercel serverless detection
app = create_app()

__all__ = ["app", "create_app", "init_db"]
