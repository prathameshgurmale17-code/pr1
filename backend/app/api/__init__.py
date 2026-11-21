from .auth import bp as auth_bp
from .people import bp as people_bp
from .users import bp as users_bp
from .admin import bp as admin_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(people_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(admin_bp)
