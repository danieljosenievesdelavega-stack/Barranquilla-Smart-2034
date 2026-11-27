"""Fábrica de la aplicación Flask de Barranquilla Smart 2034."""
import logging

from flask import Flask
from flask_cors import CORS

from .config import Config
from .errors import register_error_handlers
from .extensions import db, migrate


def create_app(overrides=None):
    app = Flask(__name__)
    if overrides and overrides.get("TESTING"):
        app.config.update(overrides)
    else:
        app.config.from_object(Config())
        if overrides:
            app.config.update(overrides)

    logging.basicConfig(level=logging.INFO)

    db.init_app(app)
    migrate.init_app(app, db)

    # Solo el frontend configurado puede llamar a la API desde el navegador
    CORS(app, resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", [])}},
         allow_headers=["Authorization", "Content-Type"], methods=["GET", "POST", "PATCH", "OPTIONS"])

    from . import models  # noqa: F401  (registra los modelos para las migraciones)
    from .routes import admin, citizen, geo, google_login, public

    app.register_blueprint(public.bp)
    app.register_blueprint(citizen.bp)
    app.register_blueprint(admin.bp)
    app.register_blueprint(google_login.bp)
    app.register_blueprint(geo.bp)
    register_error_handlers(app)

    @app.after_request
    def security_headers(resp):
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("X-Frame-Options", "DENY")
        resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        resp.headers.setdefault("Cache-Control", "no-store")
        return resp

    return app
