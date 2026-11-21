from flask import Blueprint, current_app, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from ..db import audit, get_db, timestamp
from ..security import csrf_token, get_current_user, login_required


bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def public_user(user):
    return {
        "id": user["id"], "username": user["username"], "role": user["role"],
        "active": bool(user["active"]),
        "must_change_password": bool(user["must_change_password"]),
        "created_at": user["created_at"],
        "password_updated_at": user["password_updated_at"],
    }


@bp.get("/csrf")
def get_csrf():
    return jsonify({"csrf_token": csrf_token()})


@bp.post("/login")
def login():
    payload = request.get_json(silent=True) or {}
    username = str(payload.get("username", "")).strip()
    password = str(payload.get("password", ""))
    user = get_db().execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
    if not user or not user["active"] or not check_password_hash(user["password_hash"], password):
        audit("LOGIN_FAILED", after={"username": username})
        get_db().commit()
        return jsonify({"error": "Invalid login ID or password, or account is inactive."}), 401
    session.clear()
    session["user_id"] = user["id"]
    session["_csrf"] = csrf_token()
    audit("LOGIN")
    get_db().commit()
    return jsonify({"user": public_user(user), "csrf_token": session["_csrf"]})


@bp.get("/me")
@login_required
def me():
    return jsonify({"user": public_user(get_current_user()), "csrf_token": csrf_token()})


@bp.post("/logout")
@login_required
def logout():
    audit("LOGOUT")
    get_db().commit()
    session.clear()
    return jsonify({"message": "Signed out."})


@bp.post("/forgot-password")
def forgot_password():
    payload = request.get_json(silent=True) or {}
    username = str(payload.get("username", "")).strip()
    if username:
        audit("PASSWORD_RESET_REQUESTED", after={"username": username})
        get_db().commit()
    return jsonify({"message": "If the account exists, a Super Admin can review the reset request."})


@bp.post("/change-password")
@login_required
def change_password():
    payload = request.get_json(silent=True) or {}
    user_id = get_current_user()["id"]
    user = get_db().execute("SELECT id,username,password_hash FROM users WHERE id=?", (user_id,)).fetchone()
    current_password = str(payload.get("current_password", ""))
    new_password = str(payload.get("new_password", ""))
    confirmation = str(payload.get("confirm_password", ""))
    if not check_password_hash(user["password_hash"], current_password):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_password) < current_app.config["PASSWORD_MIN_LENGTH"]:
        return jsonify({"error": "New password must contain at least 5 characters."}), 400
    if new_password != confirmation:
        return jsonify({"error": "New password and confirmation do not match."}), 400
    if check_password_hash(user["password_hash"], new_password):
        return jsonify({"error": "Choose a new password different from the current password."}), 400
    changed_at = timestamp()
    get_db().execute(
        "UPDATE users SET password_hash=?,must_change_password=0,password_updated_at=? WHERE id=?",
        (generate_password_hash(new_password), changed_at, user_id),
    )
    audit("PASSWORD_CHANGE", after={"username": user["username"], "changed_at": changed_at})
    get_db().commit()
    return jsonify({"message": "Password updated."})
