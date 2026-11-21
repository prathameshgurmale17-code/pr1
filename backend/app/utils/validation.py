from datetime import date, datetime


def validate_person(payload):
    name = " ".join(str(payload.get("name", "")).split())
    dob_text = str(payload.get("dob", "")).strip()
    gender = str(payload.get("gender", "")).strip().title()
    epic = str(payload.get("epic", "")).strip().upper()
    if not name or len(name) > 100:
        return None, "Name is required and must be at most 100 characters."
    if any(character.isdigit() for character in name):
        return None, "Name cannot contain digits."
    dob = None
    for date_format in ("%Y-%m-%d", "%d-%m-%Y"):
        try:
            dob = datetime.strptime(dob_text, date_format).date()
            break
        except ValueError:
            continue
    if dob is None:
        return None, "Date of birth must be valid (YYYY-MM-DD or DD-MM-YYYY)."
    if dob > date.today():
        return None, "Date of birth cannot be in the future."
    if gender not in ("Male", "Female", "Other"):
        return None, "Choose Male, Female, or Other for gender."
    if not epic or len(epic) > 30 or not epic.replace("-", "").isalnum():
        return None, "EPIC/reference must be alphanumeric (hyphens allowed), max 30 characters."
    return {"name": name, "dob": dob.isoformat(), "gender": gender, "epic": epic}, None


def validate_username(username):
    username = str(username or "").strip()
    if not username or len(username) > 50 or not username.replace("_", "").replace("-", "").isalnum():
        return None, "Login ID may contain letters, numbers, underscore, and hyphen (max 50)."
    return username, None
