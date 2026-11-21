import logging

from flask import Flask, jsonify

from .api import register_blueprints
from .config import load_config
from .db import close_db, init_db
from .security import register_security


def create_app(test_config=None):
    app = Flask(__name__)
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

    return app


__all__ = ["create_app", "init_db"]
