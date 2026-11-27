"""Traducción de los textos de los reportes al idioma que eligió la persona.

Orden de búsqueda para cada texto:
1. Traducciones hechas a mano de los datos de demostración (demo_translations.py).
2. Caché en la base de datos (tabla translations): cada texto se traduce una sola vez por idioma.
3. Servicio automático MyMemory (gratuito). Si falla o tarda, se deja el texto original.

Solo se traducen textos que ya están guardados en la base de datos (no es un traductor abierto).
"""
import hashlib
import logging
import re
from concurrent.futures import ThreadPoolExecutor, wait

import requests
from flask import current_app
from sqlalchemy.exc import IntegrityError

from .demo_translations import ES, TRANSLATIONS
from .extensions import db
from .models import Translation

log = logging.getLogger(__name__)

# Idioma de la interfaz → código que entiende MyMemory
LANGS = {"en": "en", "zh": "zh-CN", "hi": "hi", "fr": "fr", "ar": "ar", "bn": "bn",
         "pt": "pt-BR", "ru": "ru", "id": "id", "ja": "ja"}

MYMEMORY_URL = "https://api.mymemory.translated.net/get"
CHUNK = 450  # MyMemory acepta hasta ~500 caracteres por consulta

# Diccionario fijo de la demostración + plantillas con {b} (nombre del barrio)
_STATIC = {lang: dict(zip(ES, items)) for lang, items in TRANSLATIONS.items()}
_TEMPLATES = [(re.compile("^" + re.escape(es).replace(re.escape("{b}"), "(.+)") + "$"), i)
              for i, es in enumerate(ES) if "{b}" in es]


def valid_lang(lang):
    return lang in LANGS


def _static(text, lang):
    table = _STATIC.get(lang, {})
    if text in table:
        return table[text]
    for pattern, i in _TEMPLATES:
        m = pattern.match(text)
        if m:
            return TRANSLATIONS[lang][i].replace("{b}", m.group(1))
    return None


def _hash(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _chunks(text):
    """Parte textos largos por oraciones para respetar el límite del servicio."""
    if len(text) <= CHUNK:
        return [text]
    parts, current = [], ""
    for sentence in re.split(r"(?<=[.!?;])\s+", text):
        while len(sentence) > CHUNK:
            parts.append(sentence[:CHUNK])
            sentence = sentence[CHUNK:]
        if len(current) + len(sentence) + 1 > CHUNK and current:
            parts.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        parts.append(current)
    return parts


def _mymemory(text, lang, email, timeout):
    out = []
    for part in _chunks(text):
        params = {"q": part, "langpair": f"es|{LANGS[lang]}"}
        if email:
            params["de"] = email
        resp = requests.get(MYMEMORY_URL, params=params, timeout=timeout)
        data = resp.json()
        translated = (data.get("responseData") or {}).get("translatedText") or ""
        if data.get("responseStatus") not in (200, "200") or not translated or "MYMEMORY WARNING" in translated:
            raise RuntimeError(f"MyMemory no tradujo ({data.get('responseStatus')})")
        out.append(translated)
    return " ".join(out)


def translate_many(texts, lang):
    """Devuelve un diccionario {texto original: texto traducido}. Nunca lanza errores."""
    unique = [t for t in dict.fromkeys(texts) if t and t.strip()]
    result = {}
    if not valid_lang(lang) or not unique:
        return result

    pending = []
    for t in unique:
        fixed = _static(t, lang)
        if fixed:
            result[t] = fixed
        else:
            pending.append(t)
    if not pending:
        return result

    # Caché en la base de datos
    hashes = {_hash(t): t for t in pending}
    rows = Translation.query.filter(Translation.lang == lang, Translation.source_hash.in_(list(hashes))).all()
    for row in rows:
        result[hashes[row.source_hash]] = row.text
    missing = [t for t in pending if t not in result]
    if not missing or not current_app.config.get("TRANSLATION_ENABLED", True):
        return result

    # Servicio automático, varias consultas a la vez y con tiempo máximo
    email = current_app.config.get("MYMEMORY_EMAIL") or None
    timeout = current_app.config.get("TRANSLATION_TIMEOUT", 6)
    translated = {}
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(_mymemory, t, lang, email, timeout): t for t in missing}
        done, _ = wait(futures, timeout=timeout + 2)
        for f in done:
            try:
                translated[futures[f]] = f.result()
            except Exception as exc:  # noqa: BLE001 - el texto queda en español
                log.warning("Traducción automática falló: %s", exc)

    for t, tr in translated.items():
        result[t] = tr
        db.session.add(Translation(source_hash=_hash(t), lang=lang, text=tr))
    if translated:
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()  # otra petición ya la guardó
    return result


def translate_payloads(items, lang):
    """Traduce título, descripción, dependencia y notas de uno o varios reportes ya serializados."""
    if not valid_lang(lang):
        return items
    single = isinstance(items, dict)
    reports = [items] if single else items
    texts = []
    for r in reports:
        texts += [r.get("title"), r.get("description"), r.get("department")]
        texts += [h.get("note") for h in r.get("timeline", [])]
    table = translate_many([t for t in texts if t], lang)
    for r in reports:
        for key in ("title", "description", "department"):
            if r.get(key) in table:
                r[key] = table[r[key]]
        for h in r.get("timeline", []):
            if h.get("note") in table:
                h["note"] = table[h["note"]]
        r["lang"] = lang
    return reports[0] if single else reports
