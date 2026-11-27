"""Subida de fotos a Supabase Storage usando la clave secreta (solo en el servidor)."""
import requests
from flask import current_app

from .errors import ApiError


def supabase_upload(path: str, data: bytes, content_type: str = "image/jpeg") -> None:
    cfg = current_app.config
    try:
        resp = requests.post(
            f"{cfg['SUPABASE_URL']}/storage/v1/object/{cfg['SUPABASE_BUCKET']}/{path}",
            headers={
                "apikey": cfg["SUPABASE_SERVICE_KEY"],
                "Authorization": f"Bearer {cfg['SUPABASE_SERVICE_KEY']}",
                "Content-Type": content_type,
                "x-upsert": "false",
            },
            data=data,
            timeout=20,
        )
    except requests.RequestException:
        raise ApiError("No se pudo subir la foto. Intenta de nuevo.", 503)
    if resp.status_code not in (200, 201):
        current_app.logger.warning("Supabase Storage respondió %s", resp.status_code)
        raise ApiError("No se pudo guardar la foto. Revisa que exista el bucket.", 502)


def upload_photo(path: str, data: bytes) -> None:
    uploader = current_app.config.get("PHOTO_UPLOADER", supabase_upload)
    uploader(path, data)


def public_photo_url(path):
    if not path:
        return None
    cfg = current_app.config
    return f"{cfg['SUPABASE_URL']}/storage/v1/object/public/{cfg['SUPABASE_BUCKET']}/{path}"
