"""La URL de la base de datos se arma bien aunque la contraseña tenga símbolos."""
import pytest

from app.config import Config

BASE = {
    "SUPABASE_URL": "https://demo.supabase.co",
    "SUPABASE_ANON_KEY": "sb_publishable_x",
    "SUPABASE_SERVICE_KEY": "sb_secret_x",
    "DATABASE_URL": "postgresql://postgres.ref:{DB_PASSWORD}@aws-1-us-west-2.pooler.supabase.com:5432/postgres",
}


def test_password_with_symbols_is_encoded(monkeypatch):
    for k, v in BASE.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setenv("DB_PASSWORD", "a@b#c/d:e?")
    url = Config().SQLALCHEMY_DATABASE_URI
    assert url.startswith("postgresql+psycopg://postgres.ref:a%40b%23c%2Fd%3Ae%3F@aws-1-us-west-2")
    assert url.endswith("sslmode=require")


def test_missing_password_gives_clear_error(monkeypatch):
    for k, v in BASE.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setenv("DB_PASSWORD", "")
    with pytest.raises(RuntimeError, match="DB_PASSWORD"):
        Config()


def test_placeholder_secret_key_gives_clear_error(monkeypatch):
    for k, v in BASE.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setenv("DB_PASSWORD", "x")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "PEGA_AQUI_LA_SECRET_KEY")
    with pytest.raises(RuntimeError, match="SUPABASE_SERVICE_KEY"):
        Config()
