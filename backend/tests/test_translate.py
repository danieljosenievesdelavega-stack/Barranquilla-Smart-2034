"""Traducción de los reportes al idioma elegido."""
from app import translate
from app.models import Translation

from conftest import create_report


def make_report(client, title, description):
    return create_report(client, title=title, description=description)


def test_demo_text_uses_manual_translation(client):
    make_report(client, "Hueco profundo en vía principal",
                "Hueco de casi un metro que obliga a los carros a frenar de golpe. Es peligroso de noche.")
    data = client.get("/api/reports?lang=en").get_json()
    assert data[0]["title"] == "Deep pothole on a main road"
    assert data[0]["description"].startswith("A pothole almost one meter wide")
    assert data[0]["lang"] == "en"


def test_template_keeps_neighborhood_name(client):
    make_report(client, "Calle oscura e insegura en Rebolo", "Descripción de prueba suficiente.")
    data = client.get("/api/reports?lang=fr").get_json()
    assert data[0]["title"] == "Rue sombre et dangereuse à Rebolo"


def test_spanish_and_unknown_lang_return_original(client):
    make_report(client, "Título original de prueba", "Descripción original de prueba.")
    assert client.get("/api/reports").get_json()[0]["title"] == "Título original de prueba"
    assert client.get("/api/reports?lang=xx").get_json()[0]["title"] == "Título original de prueba"


def test_automatic_translation_is_cached(app, client, monkeypatch):
    calls = []

    def fake(text, lang, email, timeout):
        calls.append(text)
        return f"[{lang}] {text}"

    monkeypatch.setattr(translate, "_mymemory", fake)
    app.config["TRANSLATION_ENABLED"] = True
    created = make_report(client, "Poste caído en la esquina", "Un poste se cayó y bloquea el paso.")
    first = client.get(f"/api/reports/{created['id']}?lang=ru").get_json()
    assert first["title"] == "[ru] Poste caído en la esquina"
    n = len(calls)
    second = client.get(f"/api/reports/{created['id']}?lang=ru").get_json()
    assert second["title"] == first["title"]
    assert len(calls) == n  # la segunda vez sale de la caché
    with app.app_context():
        assert Translation.query.filter_by(lang="ru").count() >= 2


def test_failed_service_keeps_spanish(app, client, monkeypatch):
    def broken(*args):
        raise RuntimeError("sin conexión")

    monkeypatch.setattr(translate, "_mymemory", broken)
    app.config["TRANSLATION_ENABLED"] = True
    make_report(client, "Texto que no se puede traducir", "Descripción que tampoco se traduce.")
    assert client.get("/api/reports?lang=ja").get_json()[0]["title"] == "Texto que no se puede traducir"


def test_manual_lists_are_complete():
    for lang, items in translate.TRANSLATIONS.items():
        assert len(items) == len(translate.ES), lang
        assert set(translate.TRANSLATIONS) == set(translate.LANGS)


def test_long_text_is_split():
    parts = translate._chunks("Oración corta. " * 80)
    assert all(len(p) <= translate.CHUNK for p in parts)
