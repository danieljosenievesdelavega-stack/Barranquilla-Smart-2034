"""Esquema inicial: tablas, PostGIS, RLS y datos base (dependencias y categorías).

Revision ID: 0001
Revises:
Create Date: 2026-11-26
"""
import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

DEPARTMENTS = [
    (1, "Infraestructura Vial"),
    (2, "Alumbrado Público"),
    (3, "Aseo y Residuos"),
    (4, "Gestión del Riesgo y Drenaje"),
    (5, "Movilidad"),
    (6, "Espacio Público"),
    (7, "Seguridad Ciudadana"),
]

CATEGORIES = [
    (1, "vias", "Vías", 1),
    (2, "alumbrado", "Alumbrado", 2),
    (3, "residuos", "Residuos", 3),
    (4, "drenaje", "Drenaje e inundaciones", 4),
    (5, "movilidad", "Movilidad", 5),
    (6, "espacio-publico", "Espacio público", 6),
    (7, "seguridad", "Seguridad", 7),
]

TABLES = ["profiles", "departments", "categories", "reports", "report_status_history", "alembic_version"]


def upgrade():
    # PostGIS en el esquema "extensions" (convención de Supabase)
    op.execute("CREATE SCHEMA IF NOT EXISTS extensions")
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions")

    op.create_table(
        "profiles",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(120)),
        sa.Column("role", sa.String(20), nullable=False, server_default="citizen"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("role IN ('citizen','staff','admin')", name="ck_profiles_role"),
    )
    op.create_table(
        "departments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False, unique=True),
    )
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(40), nullable=False, unique=True),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("department_id", sa.Integer(), sa.ForeignKey("departments.id"), nullable=False),
    )
    op.create_table(
        "reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("category_id", sa.Integer(), sa.ForeignKey("categories.id"), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("description", sa.String(1000), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("locality", sa.String(60), nullable=False),
        sa.Column("photo_path", sa.String(255)),
        sa.Column("status", sa.String(20), nullable=False, server_default="recibido"),
        sa.Column("department_id", sa.Integer(), sa.ForeignKey("departments.id")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("resolved_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint(
            "status IN ('recibido','en_revision','asignado','en_atencion','resuelto','rechazado')",
            name="ck_reports_status",
        ),
        sa.CheckConstraint("latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180", name="ck_reports_coords"),
    )
    op.create_index("ix_reports_user_id", "reports", ["user_id"])
    op.create_index("ix_reports_category_id", "reports", ["category_id"])
    op.create_index("ix_reports_status", "reports", ["status"])
    op.create_index("ix_reports_locality", "reports", ["locality"])
    op.create_index("ix_reports_created_at", "reports", ["created_at"])

    # Punto geográfico calculado automáticamente a partir de latitud/longitud
    op.execute(
        "ALTER TABLE reports ADD COLUMN geom extensions.geography(Point, 4326) "
        "GENERATED ALWAYS AS (extensions.ST_SetSRID(extensions.ST_MakePoint(longitude, latitude), 4326)"
        "::extensions.geography) STORED"
    )
    op.execute("CREATE INDEX ix_reports_geom ON reports USING GIST (geom)")

    op.create_table(
        "report_status_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("report_id", sa.Integer(), sa.ForeignKey("reports.id", ondelete="CASCADE"), nullable=False),
        sa.Column("from_status", sa.String(20)),
        sa.Column("to_status", sa.String(20), nullable=False),
        sa.Column("note", sa.String(500)),
        sa.Column("changed_by", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_report_status_history_report_id", "report_status_history", ["report_id"])

    departments = sa.table("departments", sa.column("id", sa.Integer), sa.column("name", sa.String))
    op.bulk_insert(departments, [{"id": i, "name": n} for i, n in DEPARTMENTS])
    categories = sa.table(
        "categories",
        sa.column("id", sa.Integer),
        sa.column("slug", sa.String),
        sa.column("name", sa.String),
        sa.column("department_id", sa.Integer),
    )
    op.bulk_insert(categories, [{"id": i, "slug": s, "name": n, "department_id": d} for i, s, n, d in CATEGORIES])
    op.execute("SELECT setval(pg_get_serial_sequence('departments','id'), (SELECT MAX(id) FROM departments))")
    op.execute("SELECT setval(pg_get_serial_sequence('categories','id'), (SELECT MAX(id) FROM categories))")

    # RLS activo y SIN políticas: la API pública de Supabase (anon/authenticated) no puede
    # leer ni escribir estas tablas. Solo el backend Flask (dueño de las tablas) accede.
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade():
    op.drop_table("report_status_history")
    op.drop_table("reports")
    op.drop_table("categories")
    op.drop_table("departments")
    op.drop_table("profiles")
