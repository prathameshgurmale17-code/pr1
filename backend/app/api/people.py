import sqlite3

from flask import Blueprint, jsonify, request, Response

from ..db import audit, get_db, timestamp
from ..security import login_required, roles_required
from ..services.people import import_csv
from ..utils.validation import validate_person


bp = Blueprint("people", __name__, url_prefix="/api/people")


def serialize_person(row):
    return {"id": row["id"], "name": row["name"], "dob": row["dob"], "gender": row["gender"], "epic": row["epic"]}


@bp.get("")
@login_required
def list_people():
    query = request.args.get("q", "").strip()
    ordering = {
        "name": "LOWER(name) ASC",
        "dob_asc": "dob ASC",
        "dob_desc": "dob DESC",
        "gender": "gender ASC, LOWER(name) ASC",
        "epic": "epic ASC",
    }.get(request.args.get("sort", "name"), "LOWER(name) ASC")
    if query:
        rows = get_db().execute(
            f"SELECT * FROM people WHERE LOWER(name) LIKE LOWER(?) OR LOWER(epic) LIKE LOWER(?) ORDER BY {ordering}",
            (f"%{query}%", f"%{query}%"),
        ).fetchall()
    else:
        rows = get_db().execute(f"SELECT * FROM people ORDER BY {ordering}").fetchall()
    return jsonify({"people": [serialize_person(row) for row in rows]})


@bp.post("")
@roles_required("manager", "super_admin")
def create_person():
    payload = request.get_json(silent=True) or {}
    data, error = validate_person(payload)
    if error:
        return jsonify({"error": error}), 400
    try:
        cur = get_db().execute(
            "INSERT INTO people(name,dob,gender,epic,created_at,updated_at) VALUES(?,?,?,?,?,?)",
            (data["name"], data["dob"], data["gender"], data["epic"], timestamp(), timestamp()),
        )
        audit("CREATE_PERSON", cur.lastrowid, after=data)
        get_db().commit()
        row = get_db().execute("SELECT * FROM people WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify({"person": serialize_person(row)}), 201
    except sqlite3.IntegrityError:
        get_db().rollback()
        return jsonify({"error": "That EPIC/reference number already exists."}), 409


@bp.put("/<int:person_id>")
@roles_required("manager", "super_admin")
def update_person(person_id):
    row = get_db().execute("SELECT * FROM people WHERE id=?", (person_id,)).fetchone()
    if not row:
        return jsonify({"error": "Person record not found."}), 404
    before = serialize_person(row)
    data, error = validate_person(request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), 400
    try:
        get_db().execute(
            "UPDATE people SET name=?,dob=?,gender=?,epic=?,updated_at=? WHERE id=?",
            (data["name"], data["dob"], data["gender"], data["epic"], timestamp(), person_id),
        )
        audit("UPDATE_PERSON", person_id, before=before, after=data)
        get_db().commit()
        updated = get_db().execute("SELECT * FROM people WHERE id=?", (person_id,)).fetchone()
        return jsonify({"person": serialize_person(updated)})
    except sqlite3.IntegrityError:
        get_db().rollback()
        return jsonify({"error": "That EPIC/reference number is already assigned to another record."}), 409


@bp.delete("/<int:person_id>")
@roles_required("super_admin")
def delete_person(person_id):
    row = get_db().execute("SELECT * FROM people WHERE id=?", (person_id,)).fetchone()
    if not row:
        return jsonify({"error": "Person record not found."}), 404
    old = serialize_person(row)
    get_db().execute("DELETE FROM people WHERE id=?", (person_id,))
    audit("DELETE_PERSON", person_id, before=old)
    get_db().commit()
    return jsonify({"message": "Record deleted."})


@bp.post("/import")
@roles_required("manager", "super_admin")
def import_people():
    result, status = import_csv(request.files.get("file"))
    return jsonify(result), status


@bp.get("/import-template")
@roles_required("manager", "super_admin")
def import_template():
    content = "name,dob,gender,epic\r\nExample Person,25-12-2000,Other,DEMO-0001\r\n"
    return Response(content, mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=people-import-template.csv"})
