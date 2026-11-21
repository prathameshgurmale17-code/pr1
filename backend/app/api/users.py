import sqlite3

from flask import Blueprint, current_app, jsonify, request
from werkzeug.security import generate_password_hash

from ..db import audit, get_db, timestamp
from ..security import get_current_user, roles_required
from ..utils.validation import validate_username


bp = Blueprint("users", __name__, url_prefix="/api/users")
VALID_ROLES = ("user", "manager", "super_admin")


@bp.get("")
@roles_required("super_admin")
def list_users():
    rows = get_db().execute("SELECT id,username,role,active,created_at,must_change_password,password_updated_at FROM users ORDER BY username").fetchall()
    return jsonify({"users": [dict(row, active=bool(row["active"]), must_change_password=bool(row["must_change_password"])) for row in rows]})


@bp.post("")
@roles_required("super_admin")
def create_user():
    payload = request.get_json(silent=True) or {}
    username, error = validate_username(payload.get("username"))
    password = str(payload.get("password", ""))
    role = payload.get("role", "user")
    if error:
        return jsonify({"error": error}), 400
    if len(password) < current_app.config["PASSWORD_MIN_LENGTH"]:
        return jsonify({"error": "Temporary password must contain at least 5 characters."}), 400
    if role not in VALID_ROLES:
        return jsonify({"error": "Invalid role."}), 400
    created = timestamp()
    try:
        cur = get_db().execute(
            "INSERT INTO users(username,password_hash,role,active,created_at,must_change_password,password_updated_at) VALUES(?,?,?,?,?,?,?)",
            (username, generate_password_hash(password), role, 1, created, 1, created),
        )
        audit("CREATE_USER", after={"user_id": cur.lastrowid, "username": username, "role": role})
        get_db().commit()
    except sqlite3.IntegrityError:
        get_db().rollback()
        return jsonify({"error": "That login ID already exists."}), 409
    return jsonify({"message": "User created; they must change the temporary password at first sign-in."}), 201


@bp.patch("/<int:user_id>/status")
@roles_required("super_admin")
def toggle_user(user_id):
    actor = get_current_user()
    if user_id == actor["id"]:
        return jsonify({"error": "You cannot deactivate your own account."}), 400
    target = get_db().execute("SELECT id,username,role,active FROM users WHERE id=?", (user_id,)).fetchone()
    if not target:
        return jsonify({"error": "User not found."}), 404
    if target["role"] == "super_admin" and target["active"]:
        active_admins = get_db().execute("SELECT COUNT(*) AS total FROM users WHERE role='super_admin' AND active=1").fetchone()["total"]
        if active_admins <= 1:
            return jsonify({"error": "The last active Super Admin cannot be deactivated."}), 400
    new_active = 0 if target["active"] else 1
    get_db().execute("UPDATE users SET active=? WHERE id=?", (new_active, user_id))
    audit("DEACTIVATE_USER" if not new_active else "ACTIVATE_USER", after={"user_id": user_id, "username": target["username"], "active": new_active})
    get_db().commit()
    return jsonify({"user_id": user_id, "active": bool(new_active)})


@bp.post("/<int:user_id>/reset-password")
@roles_required("super_admin")
def reset_password(user_id):
    actor = get_current_user()
    if user_id == actor["id"]:
        return jsonify({"error": "Use the change-password page to update your own password."}), 400
    target = get_db().execute("SELECT id,username FROM users WHERE id=?", (user_id,)).fetchone()
    if not target:
        return jsonify({"error": "User not found."}), 404
    payload = request.get_json(silent=True) or {}
    password = str(payload.get("password", ""))
    if len(password) < current_app.config["PASSWORD_MIN_LENGTH"]:
        return jsonify({"error": "Temporary password must contain at least 5 characters."}), 400
    reset_at = timestamp()
    get_db().execute("UPDATE users SET password_hash=?,must_change_password=1,password_updated_at=? WHERE id=?",
                     (generate_password_hash(password), reset_at, user_id))
    audit("ADMIN_PASSWORD_RESET", after={"username": target["username"], "reset_at": reset_at})
    get_db().commit()
    return jsonify({"message": "Temporary password set. Share it with the account owner through a trusted channel."})
