"""Pruebas con SQLite en memoria. Supabase (auth y storage) se reemplaza por dobles de prueba."""
import io
import os
import uuid

import pytest
from PIL import Image

from app import create_app
from app.extensions import db
from app.models import Category, Department, Profile

USERS = {
    "token-ana": {"id": str(uuid.UUID(int=1)), "email": "ana@example.com", "user_metadata": {"full_name": "Ana"}},
    "token-beto": {"id": str(uuid.UUID(int=2)), "email": "beto@example.com", "user_metadata": {}},
    "token-staff": {"id": str(uuid.UUID(int=3)), "email": "staff@example.com", "user_metadata": {}},
}


@pytest.fixture
def uploads():
    return []


@pytest.fixture
def app(uploads):
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": os.getenv("TEST_DATABASE_URL", "sqlite://"),
            "SUPABASE_URL": "https://demo.supabase.co",
            "SUPABASE_BUCKET": "report-photos",
            "MAX_PHOTO_MB": 5,
            "MAX_CONTENT_LENGTH": 6 * 1024 * 1024,
            "CORS_ORIGINS": ["http://localhost:5173"],
            "TRANSLATION_ENABLED": False,
            "AUTH_VERIFIER": lambda token: USERS.get(token),
            "PHOTO_UPLOADER": lambda path, data: uploads.append((path, data)),
        }
    )
    with app.app_context():
        db.create_all()
        d1 = Department(id=1, name="Infraestructura Vial")
        d2 = Department(id=2, name="Alumbrado Público")
        db.session.add_all([d1, d2])
        db.session.add_all(
            [
                Category(id=1, slug="vias", name="Vías", department_id=1),
                Category(id=2, slug="alumbrado", name="Alumbrado", department_id=2),
            ]
        )
        db.session.add(Profile(id=uuid.UUID(int=3), email="staff@example.com", role="staff"))
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def valid_form(**overrides):
    form = {
        "category": "vias",
        "title": "Hueco grande en la calle",
        "description": "Hay un hueco profundo frente al parque que ya causó accidentes.",
        "latitude": "10.9878",
        "longitude": "-74.7889",
        "locality": "Riomar",
    }
    form.update(overrides)
    return form


def jpeg_bytes():
    buf = io.BytesIO()
    Image.new("RGB", (40, 30), (200, 50, 50)).save(buf, format="JPEG")
    return buf.getvalue()


def create_report(client, token="token-ana", **overrides):
    resp = client.post("/api/reports", data=valid_form(**overrides), headers=auth(token))
    assert resp.status_code == 201, resp.get_json()
    return resp.get_json()
