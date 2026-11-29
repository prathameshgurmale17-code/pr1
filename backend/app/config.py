import os
from pathlib import Path
import secrets
from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")


def _secret_key():
    configured = os.environ.get("SECRET_KEY")
    if configured:
        return configured
    key_path = PROJECT_ROOT / ".secret_key"
    try:
        key = key_path.read_text(encoding="utf-8").strip()
        if key:
            return key
    except FileNotFoundError:
        pass
    key = secrets.token_urlsafe(48)
    try:
        key_path.write_text(key, encoding="utf-8")
        os.chmod(key_path, 0o600)
    except OSError:
        pass
    return key


def load_config():
    return {
        "SECRET_KEY": _secret_key(),
        "DATABASE_PATH": os.environ.get("PEOPLE_DB_PATH", str(PROJECT_ROOT / "people.db")),
        "DATABASE_URL": os.environ.get("DATABASE_URL", "").strip() or None,
        "SESSION_COOKIE_HTTPONLY": True,
        "SESSION_COOKIE_SAMESITE": "Lax",
        "SESSION_COOKIE_SECURE": os.environ.get("COOKIE_SECURE", "0") == "1",
        "MAX_CONTENT_LENGTH": 2 * 1024 * 1024,
        "CSV_MAX_BYTES": 1024 * 1024,
        "CSV_MAX_ROWS": 1000,
        "PASSWORD_MIN_LENGTH": 5,
    }
