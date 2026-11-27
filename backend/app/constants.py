"""Valores fijos del dominio: estados, transiciones, localidades y límites."""

# Estados de un reporte (clave interna -> etiqueta visible)
STATUS_LABELS = {
    "recibido": "Recibido",
    "en_revision": "En revisión",
    "asignado": "Asignado",
    "en_atencion": "En atención",
    "resuelto": "Resuelto",
    "rechazado": "Rechazado",
}

# Caminos permitidos entre estados. Solo el servidor decide si un cambio es válido.
TRANSITIONS = {
    "recibido": ["en_revision", "rechazado"],
    "en_revision": ["asignado", "rechazado"],
    "asignado": ["en_atencion"],
    "en_atencion": ["resuelto"],
    "resuelto": [],
    "rechazado": [],
}

# Estados que exigen una nota para que el ciudadano sepa el motivo
NOTE_REQUIRED = {"rechazado", "resuelto"}

# Localidades de Barranquilla (se usan como "zona" en los indicadores)
LOCALITIES = [
    "Riomar",
    "Norte-Centro Histórico",
    "Suroccidente",
    "Metropolitana",
    "Suroriente",
]

# Recuadro aproximado del área metropolitana de Barranquilla
BBOX = {"lat_min": 10.85, "lat_max": 11.10, "lng_min": -74.95, "lng_max": -74.70}

ROLES = ("citizen", "staff", "admin")
STAFF_ROLES = ("staff", "admin")

# Máximo de reportes que un usuario puede crear por hora (anti-spam)
MAX_REPORTS_PER_HOUR = 5
