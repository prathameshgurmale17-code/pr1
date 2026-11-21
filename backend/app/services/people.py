import csv
import io
import sqlite3

from flask import current_app

from ..db import audit, get_db, timestamp
from ..utils.validation import validate_person


def import_csv(upload):
    if upload is None or not upload.filename:
        return {"error": "Choose a CSV file to upload."}, 400
    if not upload.filename.lower().endswith(".csv"):
        return {"error": "Only .csv files are supported."}, 415
    raw = upload.stream.read(current_app.config["CSV_MAX_BYTES"] + 1)
    if len(raw) > current_app.config["CSV_MAX_BYTES"]:
        return {"error": "The CSV file must be 1 MB or smaller."}, 413
    try:
        content = raw.decode("utf-8-sig")
        reader = csv.reader(io.StringIO(content, newline=""))
        headers = [value.strip().lower() for value in next(reader)]
    except StopIteration:
        return {"error": "The CSV file is empty."}, 400
    except (UnicodeDecodeError, csv.Error):
        return {"error": "The CSV must be a valid UTF-8 CSV file."}, 400

    required = ("name", "dob", "gender", "epic")
    if len(headers) != len(set(headers)) or set(headers) != set(required):
        return {"error": "CSV headers must be name,dob,gender,epic (any order)."}, 400

    indices = {name: headers.index(name) for name in required}
    existing = {row["epic"].upper() for row in get_db().execute("SELECT epic FROM people").fetchall()}
    seen, records, row_errors = set(), [], []
    row_count = 0
    try:
        for row_number, cells in enumerate(reader, start=2):
            if not cells or all(not cell.strip() for cell in cells):
                continue
            row_count += 1
            if row_count > current_app.config["CSV_MAX_ROWS"]:
                return {"error": "A single upload may contain at most 1,000 records."}, 413
            if len(cells) != len(headers):
                row_errors.append({"row": row_number, "error": "Expected four columns for this row."})
                continue
            data, error = validate_person({name: cells[index] for name, index in indices.items()})
            if error:
                row_errors.append({"row": row_number, "error": error})
                continue
            epic = data["epic"].upper()
            if epic in existing or epic in seen:
                row_errors.append({"row": row_number, "error": "EPIC/reference number already exists."})
                continue
            seen.add(epic)
            records.append(data)
    except csv.Error:
        return {"error": "The CSV file could not be parsed."}, 400

    if row_count == 0:
        return {"error": "The CSV has a header but no records."}, 400
    if row_errors:
        return {"error": "No records were imported. Fix the listed rows and upload again.", "row_errors": row_errors}, 422
    try:
        for data in records:
            cursor = get_db().execute(
                "INSERT INTO people(name,dob,gender,epic,created_at,updated_at) VALUES(?,?,?,?,?,?)",
                (data["name"], data["dob"], data["gender"], data["epic"], timestamp(), timestamp()),
            )
            audit("CREATE_PERSON", cursor.lastrowid, after=data)
        get_db().commit()
    except sqlite3.IntegrityError:
        get_db().rollback()
        return {"error": "Import conflicted with existing records; nothing was imported."}, 409
    return {"message": "CSV import completed.", "imported": len(records)}, 200
