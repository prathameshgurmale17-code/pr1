import os
import getpass

from werkzeug.security import generate_password_hash

from .app import create_app, init_db
from .app.db import get_db, timestamp


def create_initial_admin(app):
    username = os.environ.get("ADMIN_USERNAME") or input("Choose Super Admin login ID: ").strip()
    password = os.environ.get("ADMIN_PASSWORD")
    if not password:
        password = getpass.getpass("Choose Super Admin password (minimum 5 characters): ")
        confirmation = getpass.getpass("Confirm password: ")
        if password != confirmation:
            print("Passwords do not match. No account was created.")
            return
    if not username or len(username) > 50 or not username.replace("_", "").replace("-", "").isalnum():
        print("Invalid login ID. Use letters, numbers, underscore, or hyphen (max 50).")
        return
    if len(password) < app.config["PASSWORD_MIN_LENGTH"]:
        print("Password must contain at least 5 characters. No account was created.")
        return

    with app.app_context():
        connection = get_db()
        exists = connection.execute("SELECT 1 FROM users WHERE role='super_admin' LIMIT 1").fetchone()
        if exists:
            print("A Super Admin already exists; no account was created.")
        else:
            connection.execute(
                "INSERT INTO users(username,password_hash,role,active,created_at,must_change_password,password_updated_at) VALUES(?,?,?,?,?,?,?)",
                (username, generate_password_hash(password), "super_admin", 1, timestamp(), 0, timestamp()),
            )
            connection.commit()
            print("Initial Super Admin created successfully. Keep the password private.")


def main(app=None):
    app = app or create_app()
    with app.app_context():
        init_db(app)
    import sys
    if "--create-admin" in sys.argv:
        create_initial_admin(app)
        return
    print("Starting Secure People Manager API at http://127.0.0.1:5000")
    app.run(host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", "5000")), debug=False)


if __name__ == "__main__":
    main()
