"""Configuración por entorno. Todo lo que cambia entre entornos se lee de variables."""
import os
from urllib.parse import quote

REQUIRED_VARS = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_KEY"]
PLACEHOLDERS = ("PEGA_AQUI", "[YOUR", "TU_REF")


def _build_db_url() -> str:
    """Arma la URL de la base de datos. Si contiene {DB_PASSWORD}, inserta la contraseña de DB_PASSWORD
    codificada, así funciona aunque tenga símbolos como @ # / : ?"""
    url = os.environ["DATABASE_URL"].strip()
    if "{DB_PASSWORD}" in url:
        password = os.getenv("DB_PASSWORD", "")
        if not password or any(p in password for p in PLACEHOLDERS):
            raise RuntimeError("Falta DB_PASSWORD en backend/.env: escribe la contraseña de la base de datos después del =.")
        url = url.replace("{DB_PASSWORD}", quote(password, safe=""))
    if any(p in url for p in PLACEHOLDERS) or "://" not in url:
        raise RuntimeError("DATABASE_URL en backend/.env no está completa. Revisa el README.")
    return url


def _normalize_db_url(url: str) -> str:
    """Supabase entrega 'postgresql://...'; SQLAlchemy con psycopg 3 usa 'postgresql+psycopg://'."""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    if url.startswith("postgresql+psycopg://") and "sslmode=" not in url:
        url += ("&" if "?" in url else "?") + "sslmode=require"
    return url


class Config:
    def __init__(self):
        missing = [name for name in REQUIRED_VARS if not os.getenv(name)]
        if missing:
            raise RuntimeError(
                "Faltan variables de entorno: " + ", ".join(missing)
                + ". Copia backend/.env.example a backend/.env y complétalo."
            )
        if any(p in os.environ["SUPABASE_SERVICE_KEY"] for p in PLACEHOLDERS):
            raise RuntimeError("Falta SUPABASE_SERVICE_KEY en backend/.env (la secret key de Supabase).")
        self.SQLALCHEMY_DATABASE_URI = _normalize_db_url(_build_db_url())
        self.SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}
        self.SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
        self.SUPABASE_ANON_KEY = os.environ["SUPABASE_ANON_KEY"]
        self.SUPABASE_SERVICE_KEY = os.environ["SUPABASE_SERVICE_KEY"]
        self.SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "report-photos")
        self.CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
        self.MAX_PHOTO_MB = int(os.getenv("MAX_PHOTO_MB", "5"))
        # Límite duro de Flask para el cuerpo de la petición (foto + campos)
        self.MAX_CONTENT_LENGTH = (self.MAX_PHOTO_MB + 1) * 1024 * 1024
        self.JSON_SORT_KEYS = False
        # Traducción automática de los reportes (MyMemory). Con correo el límite diario es mayor.
        self.TRANSLATION_ENABLED = os.getenv("TRANSLATION_ENABLED", "true").lower() != "false"
        self.MYMEMORY_EMAIL = os.getenv("MYMEMORY_EMAIL", "").strip()
        # ID de cliente OAuth (Google Cloud Console). No es secreto: también va en el frontend.
        self.GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
