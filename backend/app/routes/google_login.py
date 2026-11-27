"""Inicio de sesión con Google usando un cliente OAuth creado en Google Cloud Console.

Flujo (no hace falta activar Google dentro de Supabase):
1. El navegador muestra el botón oficial de Google (Google Identity Services) y recibe un
   "ID token" firmado por Google.
2. Este endpoint verifica la firma, el emisor, la fecha y que el token sea para NUESTRO
   GOOGLE_CLIENT_ID, y que el correo esté verificado por Google.
3. Con la clave secreta de Supabase (solo en el servidor) crea el usuario si no existe y genera
   un enlace de acceso de un solo uso. El navegador lo canjea por una sesión normal de Supabase.
"""
import requests
from flask import Blueprint, current_app, jsonify, request

from ..errors import ApiError

bp = Blueprint("google_login", __name__, url_prefix="/api/auth")

GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


def google_verify(credential: str, client_id: str):
    """Valida el ID token de Google. Devuelve sus datos o None si no es válido."""
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    try:
        info = id_token.verify_oauth2_token(credential, google_requests.Request(), client_id)
    except ValueError:
        return None
    if info.get("iss") not in GOOGLE_ISSUERS:
        return None
    return info


def _admin_headers(cfg):
    key = cfg["SUPABASE_SERVICE_KEY"]
    return {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}


def supabase_magic_token(email: str, full_name: str, picture: str):
    """Crea el usuario (si no existe) y devuelve un token de acceso de un solo uso."""
    cfg = current_app.config
    base = f"{cfg['SUPABASE_URL']}/auth/v1/admin"
    try:
        created = requests.post(
            f"{base}/users",
            headers=_admin_headers(cfg),
            json={
                "email": email,
                "email_confirm": True,  # Google ya verificó el correo
                "user_metadata": {"full_name": full_name, "avatar_url": picture, "login": "google"},
            },
            timeout=10,
        )
        # 422 = el usuario ya existía (por ejemplo, se registró antes con correo y contraseña)
        if created.status_code not in (200, 201, 422):
            current_app.logger.warning("Supabase admin/users respondió %s", created.status_code)
            raise ApiError("No se pudo crear tu cuenta. Intenta de nuevo.", 502)
        link = requests.post(
            f"{base}/generate_link",
            headers=_admin_headers(cfg),
            json={"type": "magiclink", "email": email},
            timeout=10,
        )
    except requests.RequestException:
        raise ApiError("Servicio de autenticación no disponible, intenta de nuevo.", 503)
    if link.status_code != 200:
        current_app.logger.warning("Supabase generate_link respondió %s", link.status_code)
        raise ApiError("No se pudo iniciar sesión con Google. Intenta de nuevo.", 502)
    data = link.json()
    token = data.get("hashed_token") or (data.get("properties") or {}).get("hashed_token")
    if not token:
        raise ApiError("No se pudo iniciar sesión con Google. Intenta de nuevo.", 502)
    return token


@bp.post("/google")
def google_login():
    client_id = current_app.config.get("GOOGLE_CLIENT_ID")
    if not client_id:
        raise ApiError("El inicio con Google no está configurado (falta GOOGLE_CLIENT_ID).", 501)
    body = request.get_json(silent=True) or {}
    credential = body.get("credential")
    if not isinstance(credential, str) or not (20 < len(credential) < 5000):
        raise ApiError("Falta el token de Google.", 400)

    verify = current_app.config.get("GOOGLE_TOKEN_VERIFIER", google_verify)
    info = verify(credential, client_id)
    if not info:
        raise ApiError("No se pudo validar tu cuenta de Google.", 401)
    # El "nonce" lo generó el navegador antes de ir a Google: evita reutilizar tokens robados
    nonce = body.get("nonce")
    if nonce is not None and info.get("nonce") != nonce:
        raise ApiError("No se pudo validar tu cuenta de Google.", 401)
    email = (info.get("email") or "").strip().lower()
    if not email or info.get("email_verified") not in (True, "true"):
        raise ApiError("Tu cuenta de Google no tiene un correo verificado.", 401)

    issue = current_app.config.get("GOOGLE_SESSION_ISSUER", supabase_magic_token)
    token = issue(email, (info.get("name") or "")[:120], info.get("picture") or "")
    return jsonify({"token_hash": token, "email": email})
