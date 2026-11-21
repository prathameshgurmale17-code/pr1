import hmac
import secrets
from functools import wraps

from flask import jsonify, request, session

from .db import get_db


def get_current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    return get_db().execute(
        "SELECT id,username,role,active,must_change_password,created_at,password_updated_at FROM users WHERE id=?",
        (user_id,),
    ).fetchone()


def csrf_token():
    if "_csrf" not in session:
        session["_csrf"] = secrets.token_urlsafe(32)
    return session["_csrf"]


def register_security(app):
    @app.before_request
    def protect_mutations():
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return None
        expected = session.get("_csrf", "")
        supplied = request.headers.get("X-CSRF-Token") or request.form.get("_csrf", "")
        if not supplied and request.is_json:
            supplied = (request.get_json(silent=True) or {}).get("_csrf", "")
        if not expected or not supplied or not hmac.compare_digest(expected, supplied):
            return jsonify({"error": "Invalid or missing CSRF token."}), 400


def login_required(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        user = get_current_user()
        if not user or not user["active"]:
            session.clear()
            return jsonify({"error": "Authentication required."}), 401
        if user["must_change_password"] and request.endpoint not in ("auth.change_password", "auth.me", "auth.logout"):
            return jsonify({"error": "Change your temporary password to continue.", "code": "PASSWORD_CHANGE_REQUIRED"}), 428
        return fn(*args, **kwargs)
    return wrapped


def roles_required(*roles):
    def decorator(fn):
        @wraps(fn)
        @login_required
        def wrapped(*args, **kwargs):
            user = get_current_user()
            if user["role"] not in roles:
                return jsonify({"error": "You do not have permission to perform this action."}), 403
            return fn(*args, **kwargs)
        return wrapped
    return decorator
