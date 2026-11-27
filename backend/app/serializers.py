"""Convierte modelos a JSON. La versión pública NUNCA incluye datos del autor."""
from .constants import STATUS_LABELS
from .storage import public_photo_url


def _iso(dt):
    return dt.isoformat() if dt else None


def report_public(r, with_timeline=False):
    data = {
        "id": r.id,
        "title": r.title,
        "description": r.description,
        "category": {"slug": r.category.slug, "name": r.category.name},
        "locality": r.locality,
        "latitude": r.latitude,
        "longitude": r.longitude,
        "status": r.status,
        "status_label": STATUS_LABELS[r.status],
        "department": r.department.name if r.department else None,
        "photo_url": public_photo_url(r.photo_path),
        "created_at": _iso(r.created_at),
        "updated_at": _iso(r.updated_at),
        "resolved_at": _iso(r.resolved_at),
    }
    if with_timeline:
        # Línea de tiempo sin indicar qué funcionario hizo cada cambio
        data["timeline"] = [
            {
                "from_status": h.from_status,
                "to_status": h.to_status,
                "to_label": STATUS_LABELS[h.to_status],
                "note": h.note,
                "created_at": _iso(h.created_at),
            }
            for h in r.history
        ]
    return data


def report_staff(r):
    """Vista para personal: incluye el correo del autor y quién hizo cada cambio."""
    data = report_public(r, with_timeline=True)
    data["author_email"] = r.author.email if r.author else None
    data["category"]["department_id"] = r.category.department_id
    data["department_id"] = r.department_id
    for item, h in zip(data["timeline"], r.history):
        item["changed_by"] = str(h.changed_by)
    return data


def profile_json(p):
    return {"id": str(p.id), "email": p.email, "full_name": p.full_name, "role": p.role}
