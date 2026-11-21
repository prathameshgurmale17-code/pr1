import json
import re
import sqlite3
from datetime import datetime

from flask import current_app, g, request, session


SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('super_admin','manager','user')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    must_change_password INTEGER NOT NULL DEFAULT 0,
    password_updated_at TEXT
);
CREATE TABLE IF NOT EXISTS people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dob TEXT NOT NULL,
    gender TEXT NOT NULL CHECK(gender IN ('Male','Female','Other')),
    epic TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id INTEGER,
    actor_username TEXT NOT NULL,
    action TEXT NOT NULL,
    person_id INTEGER,
    before_json TEXT,
    after_json TEXT,
    created_at TEXT NOT NULL,
    ip_address TEXT,
    FOREIGN KEY(actor_user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_people_name ON people(name);
CREATE INDEX IF NOT EXISTS idx_people_dob ON people(dob);
CREATE INDEX IF NOT EXISTS idx_people_gender ON people(gender);
CREATE INDEX IF NOT EXISTS idx_people_epic ON people(epic);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
"""

POSTGRES_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('super_admin','manager','user')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    must_change_password INTEGER NOT NULL DEFAULT 0,
    password_updated_at TEXT
);
CREATE TABLE IF NOT EXISTS people (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    dob TEXT NOT NULL,
    gender TEXT NOT NULL CHECK(gender IN ('Male','Female','Other')),
    epic TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER,
    actor_username TEXT NOT NULL,
    action TEXT NOT NULL,
    person_id INTEGER,
    before_json TEXT,
    after_json TEXT,
    created_at TEXT NOT NULL,
    ip_address TEXT,
    FOREIGN KEY(actor_user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_people_name ON people(name);
CREATE INDEX IF NOT EXISTS idx_people_dob ON people(dob);
CREATE INDEX IF NOT EXISTS idx_people_gender ON people(gender);
CREATE INDEX IF NOT EXISTS idx_people_epic ON people(epic);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
"""


class PostgresCursor:
    def __init__(self, cursor, lastrowid=None):
        self._cursor = cursor
        self.lastrowid = lastrowid

    def fetchone(self):
        return self._cursor.fetchone()

    def fetchall(self):
        return self._cursor.fetchall()


class PostgresConnection:
    """Small compatibility wrapper for the parameterized SQL used by this app."""
    def __init__(self, connection, integrity_error):
        self._connection = connection
        self._integrity_error = integrity_error

    def execute(self, statement, parameters=()):
        statement = statement.replace("?", "%s")
        is_insert = bool(re.match(r"^\s*INSERT\s+INTO\b", statement, re.IGNORECASE))
        if is_insert and not re.search(r"\bRETURNING\b", statement, re.IGNORECASE):
            statement = statement.rstrip().rstrip(";") + " RETURNING id"
        cursor = self._connection.cursor()
        try:
            cursor.execute(statement, parameters or ())
        except self._integrity_error as error:
            cursor.close()
            raise sqlite3.IntegrityError(str(error))
        if is_insert:
            row = cursor.fetchone()
            return PostgresCursor(cursor, row["id"])
        return PostgresCursor(cursor)

    def commit(self):
        self._connection.commit()

    def rollback(self):
        self._connection.rollback()

    def close(self):
        self._connection.close()


def connect_database(app):
    database_url = app.config.get("DATABASE_URL")
    if database_url:
        try:
            import psycopg
            from psycopg.rows import dict_row
        except ImportError as error:
            raise RuntimeError("PostgreSQL support requires psycopg. Install the backend requirements.") from error
        if database_url.startswith("postgres://"):
            database_url = "postgresql://" + database_url[len("postgres://"):]
        try:
            connection = psycopg.connect(database_url, row_factory=dict_row)
        except Exception:
            app.logger.exception("PostgreSQL connection failed; connection credentials were not logged.")
            raise
        return PostgresConnection(connection, psycopg.IntegrityError)
    try:
        connection = sqlite3.connect(app.config["DATABASE_PATH"])
    except Exception:
        app.logger.exception("SQLite connection failed; database credentials were not logged.")
        raise
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA journal_mode = WAL")
    connection.execute("PRAGMA busy_timeout = 5000")
    return connection


def timestamp():
    return datetime.now().astimezone().isoformat(timespec="seconds")


def get_db():
    if "db" not in g:
        g.db = connect_database(current_app)
    return g.db


def close_db(_error=None):
    connection = g.pop("db", None)
    if connection is not None:
        connection.close()


def init_db(app=None):
    if app is None:
        from flask import current_app
        app = current_app
    if app.config.get("DATABASE_URL"):
        connection = connect_database(app)
        try:
            for statement in POSTGRES_SCHEMA.split(";"):
                if statement.strip():
                    connection.execute(statement)
            columns = {row["column_name"] for row in connection.execute(
                "SELECT column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='users'"
            ).fetchall()}
            if "must_change_password" not in columns:
                connection.execute("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0")
            if "password_updated_at" not in columns:
                connection.execute("ALTER TABLE users ADD COLUMN password_updated_at TEXT")
            connection.commit()
            app.logger.info("PostgreSQL connection successful; application schema is ready.")
        except Exception:
            connection.rollback()
            app.logger.exception("PostgreSQL schema initialization failed.")
            raise
        finally:
            connection.close()
        return

    connection = connect_database(app)
    try:
        connection.execute("SELECT 1").fetchone()
        connection.executescript(SCHEMA)
        columns = {row[1] for row in connection.execute("PRAGMA table_info(users)")}
        if "must_change_password" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0")
        if "password_updated_at" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN password_updated_at TEXT")
        connection.commit()
        app.logger.info("SQLite connection successful; application schema is ready.")
    except Exception:
        connection.rollback()
        app.logger.exception("SQLite schema initialization failed.")
        raise
    finally:
        connection.close()


def audit(action, person_id=None, before=None, after=None, actor_username=None):
    connection = get_db()
    user_id = session.get("user_id")
    username = actor_username
    if username is None:
        user = connection.execute("SELECT username FROM users WHERE id=?", (user_id,)).fetchone() if user_id else None
        username = user["username"] if user else "SYSTEM"
    connection.execute(
        """INSERT INTO audit_logs
        (actor_user_id,actor_username,action,person_id,before_json,after_json,created_at,ip_address)
        VALUES(?,?,?,?,?,?,?,?)""",
        (user_id, username, action, person_id,
         json.dumps(before, ensure_ascii=False, sort_keys=True) if before is not None else None,
         json.dumps(after, ensure_ascii=False, sort_keys=True) if after is not None else None,
         timestamp(), request.remote_addr),
    )
