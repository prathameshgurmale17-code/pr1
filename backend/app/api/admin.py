import json

from flask import Blueprint, jsonify

from ..db import get_db
from ..security import roles_required



bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@bp.get("/employees")
@roles_required("super_admin")
def employee_details():
    accounts = get_db().execute(
        "SELECT id,username,role,active,created_at,must_change_password,password_updated_at FROM users ORDER BY username"
    ).fetchall()
    logs = get_db().execute(
        "SELECT * FROM audit_logs WHERE action IN ('LOGIN','LOGOUT','LOGIN_FAILED','PASSWORD_RESET_REQUESTED','ADMIN_PASSWORD_RESET','PASSWORD_CHANGE') ORDER BY id DESC LIMIT 500"
    ).fetchall()
    labels = {
        "LOGIN": "Successful sign-in", "LOGOUT": "Signed out", "LOGIN_FAILED": "Failed sign-in attempt",
        "PASSWORD_RESET_REQUESTED": "Password reset requested", "ADMIN_PASSWORD_RESET": "Temporary password reset",
        "PASSWORD_CHANGE": "Password changed",
    }
    last_login, events = {}, []
    for row in logs:
        event = dict(row)
        if event["action"] == "LOGIN" and event["actor_user_id"] and event["actor_user_id"] not in last_login:
            last_login[event["actor_user_id"]] = event["created_at"]
        details = {}
        if event["after_json"]:
            try:
                details = json.loads(event["after_json"])
            except (TypeError, ValueError):
                pass
        events.append({
            "created_at": event["created_at"],
            "username": details.get("username") or event["actor_username"],
            "action": event["action"], "label": labels.get(event["action"], event["action"]),
            "ip_address": event["ip_address"],
        })
    employees = []
    for row in accounts:
        employee = dict(row)
        employee["active"] = bool(employee["active"])
        employee["must_change_password"] = bool(employee["must_change_password"])
        employee["last_login"] = last_login.get(employee["id"])
        employees.append(employee)
    return jsonify({"employees": employees, "events": events})


@bp.get("/audit")
@roles_required("super_admin")
def audit_logs():
    rows = get_db().execute("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 500").fetchall()
    return jsonify({"logs": [dict(row) for row in rows]})
