"""Nuevas categorías: clima extremo, arroyos e incendios (y la dependencia de Bomberos).

Revision ID: 0002
Revises: 0001
"""
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("INSERT INTO departments (name) VALUES ('Bomberos') ON CONFLICT (name) DO NOTHING")
    op.execute(
        """
        INSERT INTO categories (slug, name, department_id)
        SELECT v.slug, v.name, d.id
        FROM (VALUES
            ('clima', 'Clima extremo', 'Gestión del Riesgo y Drenaje'),
            ('arroyo', 'Arroyos', 'Gestión del Riesgo y Drenaje'),
            ('incendio', 'Incendios', 'Bomberos')
        ) AS v(slug, name, department)
        JOIN departments d ON d.name = v.department
        ON CONFLICT (slug) DO NOTHING
        """
    )


def downgrade():
    op.execute("DELETE FROM categories WHERE slug IN ('clima', 'arroyo', 'incendio') "
               "AND id NOT IN (SELECT DISTINCT category_id FROM reports)")
    op.execute("DELETE FROM departments WHERE name = 'Bomberos' "
               "AND id NOT IN (SELECT department_id FROM categories)")
