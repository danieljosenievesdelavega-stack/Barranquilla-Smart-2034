"""Validación de entrada con marshmallow. Solo se aceptan los campos declarados
(los demás se rechazan), así nadie puede enviar 'status' o 'user_id' al crear un reporte."""
from marshmallow import RAISE, Schema, ValidationError, fields, post_load, validate

from .constants import BBOX, LOCALITIES, STATUS_LABELS


class ReportCreateSchema(Schema):
    class Meta:
        unknown = RAISE

    category = fields.String(required=True, validate=validate.Length(min=1, max=40))
    title = fields.String(required=True, validate=validate.Length(min=5, max=120))
    description = fields.String(required=True, validate=validate.Length(min=10, max=1000))
    latitude = fields.Float(required=True, validate=validate.Range(BBOX["lat_min"], BBOX["lat_max"]))
    longitude = fields.Float(required=True, validate=validate.Range(BBOX["lng_min"], BBOX["lng_max"]))
    locality = fields.String(required=True, validate=validate.OneOf(LOCALITIES))


class StatusChangeSchema(Schema):
    class Meta:
        unknown = RAISE

    status = fields.String(required=True, validate=validate.OneOf(list(STATUS_LABELS)))
    note = fields.String(load_default=None, allow_none=True, validate=validate.Length(max=500))
    department_id = fields.Integer(load_default=None, allow_none=True)

    @post_load
    def strip_note(self, data, **kwargs):
        if data.get("note") is not None:
            data["note"] = data["note"].strip() or None
        return data


class ReportFilterSchema(Schema):
    class Meta:
        unknown = RAISE

    status = fields.String(load_default=None, validate=validate.OneOf(list(STATUS_LABELS)))
    category = fields.String(load_default=None, validate=validate.Length(max=40))
    locality = fields.String(load_default=None, validate=validate.OneOf(LOCALITIES))


def clean_text(data: dict, keys) -> dict:
    """Quita espacios sobrantes; el texto se muestra luego como texto plano (React escapa HTML)."""
    for key in keys:
        if isinstance(data.get(key), str):
            data[key] = " ".join(data[key].split()) if key == "title" else data[key].strip()
    return data


__all__ = ["ReportCreateSchema", "StatusChangeSchema", "ReportFilterSchema", "ValidationError", "clean_text"]
