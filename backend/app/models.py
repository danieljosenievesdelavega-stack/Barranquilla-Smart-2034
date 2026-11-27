"""Modelo de datos. La columna geográfica (PostGIS) se crea en la migración, no aquí,
para que las pruebas puedan correr con SQLite."""
import uuid
from datetime import datetime, timezone

from .extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Profile(db.Model):
    __tablename__ = "profiles"

    # Mismo id que el usuario de Supabase Auth
    id = db.Column(db.Uuid, primary_key=True)
    email = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120))
    role = db.Column(db.String(20), nullable=False, default="citizen")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (db.CheckConstraint("role IN ('citizen','staff','admin')", name="ck_profiles_role"),)


class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False, unique=True)


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(40), nullable=False, unique=True)
    name = db.Column(db.String(80), nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"), nullable=False)

    department = db.relationship("Department")


class Report(db.Model):
    __tablename__ = "reports"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Uuid, db.ForeignKey("profiles.id"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=False, index=True)
    title = db.Column(db.String(120), nullable=False)
    description = db.Column(db.String(1000), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    locality = db.Column(db.String(60), nullable=False, index=True)
    photo_path = db.Column(db.String(255))
    status = db.Column(db.String(20), nullable=False, default="recibido", index=True)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"))
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    resolved_at = db.Column(db.DateTime(timezone=True))

    author = db.relationship("Profile")
    category = db.relationship("Category")
    department = db.relationship("Department")
    history = db.relationship(
        "StatusHistory", back_populates="report", order_by="StatusHistory.created_at", cascade="all, delete-orphan"
    )

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('recibido','en_revision','asignado','en_atencion','resuelto','rechazado')",
            name="ck_reports_status",
        ),
    )


class StatusHistory(db.Model):
    __tablename__ = "report_status_history"

    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey("reports.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = db.Column(db.String(20))
    to_status = db.Column(db.String(20), nullable=False)
    note = db.Column(db.String(500))
    changed_by = db.Column(db.Uuid, db.ForeignKey("profiles.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    report = db.relationship("Report", back_populates="history")


def new_photo_name() -> str:
    return f"{uuid.uuid4().hex}.jpg"


class Translation(db.Model):
    """Caché de traducciones automáticas de textos de los reportes (título, descripción, notas)."""

    __tablename__ = "translations"

    id = db.Column(db.Integer, primary_key=True)
    source_hash = db.Column(db.String(64), nullable=False)
    lang = db.Column(db.String(8), nullable=False)
    text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (db.UniqueConstraint("source_hash", "lang", name="uq_translations_hash_lang"),)
