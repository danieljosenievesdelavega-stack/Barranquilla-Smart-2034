"""Autenticación con Supabase Auth y autorización por rol.

El navegador inicia sesión directamente con Supabase y envía el token (JWT) en la
cabecera Authorization. Flask lo valida preguntándole a Supabase quién es el usuario;
así no hay que manejar contraseñas en este backend.
"""
import uuid
from functools import wraps

import requests
from flask import current_app, g, request

from .constants import STAFF_ROLES
from .errors import ApiError
from .extensions import db
from .models import Profile


def supabase_verify_token(token: str):
    """Devuelve el usuario de Supabase ({id, email, user_metadata}) o None si el token no es válido."""
    cfg = current_app.config
    try:
        resp = requests.get(
            f"{cfg['SUPABASE_URL']}/auth/v1/user",
            headers={"apikey": cfg["SUPABASE_ANON_KEY"], "Authorization": f"Bearer {token}"},
            timeout=5,
        )
    except requests.RequestException:
        current_app.logger.warning("No se pudo contactar a Supabase Auth")
        raise ApiError("Servicio de autenticación no disponible, intenta de nuevo.", 503)
    if resp.status_code != 200:
        return None
    return resp.json()


def _current_profile():
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        raise ApiError("Debes iniciar sesión.", 401)
    token = header[len("Bearer "):].strip()
    verifier = current_app.config.get("AUTH_VERIFIER", supabase_verify_token)
    user = verifier(token)
    if not user or not user.get("id"):
        raise ApiError("Sesión inválida o vencida. Inicia sesión de nuevo.", 401)

    user_id = uuid.UUID(str(user["id"]))
    profile = db.session.get(Profile, user_id)
    if profile is None:
        # Primer ingreso: se crea el perfil siempre como ciudadano.
        # El rol nunca se toma de datos que envíe el usuario.
        meta = user.get("user_metadata") or {}
        profile = Profile(
            id=user_id,
            email=user.get("email") or "",
            full_name=(meta.get("full_name") or "")[:120] or None,
            role="citizen",
        )
        db.session.add(profile)
        db.session.commit()
    return profile


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        g.profile = _current_profile()
        return view(*args, **kwargs)

    return wrapper


def staff_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        g.profile = _current_profile()
        if g.profile.role not in STAFF_ROLES:
            raise ApiError("No tienes permiso para esta acción.", 403)
        return view(*args, **kwargs)

    return wrapper
