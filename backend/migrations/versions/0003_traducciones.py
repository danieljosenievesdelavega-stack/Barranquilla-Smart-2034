"""Caché de traducciones automáticas de los reportes.

Revision ID: 0003
Revises: 0002
"""
import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "translations",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("source_hash", sa.String(64), nullable=False),
        sa.Column("lang", sa.String(8), nullable=False),
        sa.Column("text", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("source_hash", "lang", name="uq_translations_hash_lang"),
    )
    # Igual que las demás tablas: solo el backend (Flask) accede; nadie entra con la API pública de Supabase
    op.execute("ALTER TABLE translations ENABLE ROW LEVEL SECURITY")


def downgrade():
    op.drop_table("translations")
