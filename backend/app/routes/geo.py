"""Buscar una dirección de Barranquilla y devolver su punto en el mapa (geocodificación).

Usa datos abiertos de OpenStreetMap:
1. Direcciones tipo "Calle 72 # 54-30": se busca el cruce de la Calle 72 con la Carrera 54
   (primero con las geometrías de Nominatim y, si no alcanza, con Overpass).
2. Cualquier otra cosa (un lugar, un barrio, "Estadio Metropolitano"): búsqueda normal en Nominatim.
El resultado es aproximado: la persona siempre lo ve en el mapa y lo puede corregir.
"""
import math
import re
import threading
import time
import unicodedata

import requests
from flask import Blueprint, current_app, jsonify, request

from ..errors import ApiError

bp = Blueprint("geo", __name__, url_prefix="/api")

BBOX = {"lat_min": 10.85, "lat_max": 11.10, "lng_min": -74.95, "lng_max": -74.70}
VIEWBOX = "-74.95,11.10,-74.70,10.85"
NOMINATIM = "https://nominatim.openstreetmap.org/search"
OVERPASS = "https://overpass-api.de/api/interpreter"
HEADERS = {"User-Agent": "BarranquillaSmart2034/1.0 (prototipo academico QuiJam)"}

# Tipos de vía y su perpendicular en la cuadrícula de Barranquilla
STREET_TYPES = {
    "calle": "Calle", "cl": "Calle", "cll": "Calle", "clle": "Calle",
    "carrera": "Carrera", "cra": "Carrera", "kra": "Carrera", "kr": "Carrera", "cr": "Carrera", "carr": "Carrera",
    "diagonal": "Diagonal", "dg": "Diagonal", "diag": "Diagonal",
    "transversal": "Transversal", "tv": "Transversal", "trans": "Transversal", "tr": "Transversal",
}
CROSS = {"Calle": "Carrera", "Carrera": "Calle", "Diagonal": "Transversal", "Transversal": "Diagonal"}
ADDRESS_RE = re.compile(
    r"^\s*(?P<type>[a-z]+)\.?\s*(?P<num>\d{1,3}\s?[a-z]?)\s*(?:#|no\.?|n°|nro\.?|numero|num\.?)?\s*"
    r"(?P<cross>\d{1,3}\s?[a-z]?)\s*(?:-\s*(?P<house>\d{1,3}))?",
    re.IGNORECASE,
)

_cache = {}
_lock = threading.Lock()
_last_call = [0.0]


def _plain(text):
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn").lower()


def inside(lat, lng):
    return BBOX["lat_min"] <= lat <= BBOX["lat_max"] and BBOX["lng_min"] <= lng <= BBOX["lng_max"]


def parse_address(text):
    """'Cra 54 # 72-30' -> ('Carrera', '54', 'Calle', '72'). None si no parece una dirección de cuadrícula."""
    m = ADDRESS_RE.match(_plain(text))
    if not m:
        return None
    street = STREET_TYPES.get(m.group("type"))
    if not street:
        return None
    norm = lambda s: re.sub(r"\s+", "", s).upper()  # noqa: E731
    return street, norm(m.group("num")), CROSS[street], norm(m.group("cross"))


def _nominatim(params, timeout=12):
    # Política de uso de Nominatim: máximo 1 consulta por segundo
    with _lock:
        wait = 1.05 - (time.time() - _last_call[0])
        if wait > 0:
            time.sleep(wait)
        _last_call[0] = time.time()
    base = {"format": "jsonv2", "countrycodes": "co", "viewbox": VIEWBOX, "bounded": 1}
    resp = requests.get(NOMINATIM, params={**base, **params}, headers=HEADERS, timeout=timeout)
    resp.raise_for_status()
    return resp.json()


def _street_lines(name):
    lines = []
    for item in _nominatim({"q": f"{name}, Barranquilla", "limit": 40, "dedupe": 0, "polygon_geojson": 1}):
        if _plain(item.get("name", "")).replace(" ", "") != _plain(name).replace(" ", ""):
            continue
        geom = item.get("geojson") or {}
        if geom.get("type") == "LineString":
            lines.append(geom["coordinates"])
        elif geom.get("type") == "MultiLineString":
            lines.extend(geom["coordinates"])
    return lines


def _meters(a, b):
    return math.hypot((a[0] - b[0]) * 109_300, (a[1] - b[1]) * 110_600)


def _segment_cross(p1, p2, q1, q2):
    """Punto donde se cruzan dos tramos (lng, lat) o None."""
    d = (p2[0] - p1[0]) * (q2[1] - q1[1]) - (p2[1] - p1[1]) * (q2[0] - q1[0])
    if abs(d) < 1e-14:
        return None
    t = ((q1[0] - p1[0]) * (q2[1] - q1[1]) - (q1[1] - p1[1]) * (q2[0] - q1[0])) / d
    u = ((q1[0] - p1[0]) * (p2[1] - p1[1]) - (q1[1] - p1[1]) * (p2[0] - p1[0])) / d
    if 0 <= t <= 1 and 0 <= u <= 1:
        return (p1[1] + t * (p2[1] - p1[1]), p1[0] + t * (p2[0] - p1[0]))
    return None


def _closest(lines_a, lines_b, limit=60):
    """Cruce de dos calles: intersección exacta de sus tramos o, si no, los puntos más cercanos (< limit m)."""
    for la in lines_a:
        for lb in lines_b:
            for p1, p2 in zip(la, la[1:]):
                for q1, q2 in zip(lb, lb[1:]):
                    hit = _segment_cross(p1, p2, q1, q2)
                    if hit:
                        return hit
    best = None
    for la in lines_a:
        for lb in lines_b:
            for p in la:
                for q in lb:
                    d = _meters(p, q)
                    if best is None or d < best[0]:
                        best = (d, ((p[1] + q[1]) / 2, (p[0] + q[0]) / 2))
    return best[1] if best and best[0] <= limit else None


def _overpass_cross(a, b):
    def rx(name):
        street, num = name.split(" ", 1)
        num = re.sub(r"([0-9])([A-Z])", r"\1 ?\2", num)
        return f"^{street} {num}$"

    bbox = f"({BBOX['lat_min']},{BBOX['lng_min']},{BBOX['lat_max']},{BBOX['lng_max']})"
    query = (
        f'[out:json][timeout:8];way["highway"]["name"~"{rx(a)}",i]{bbox}->.a;'
        f'way["highway"]["name"~"{rx(b)}",i]{bbox}->.b;node(w.a)(w.b);out 1;'
    )
    resp = requests.post(OVERPASS, data={"data": query}, headers=HEADERS, timeout=9)
    resp.raise_for_status()
    nodes = resp.json().get("elements", [])
    return (nodes[0]["lat"], nodes[0]["lon"]) if nodes else None


def geocode(text):
    """Devuelve {lat, lng, label, exact} o None."""
    parsed = parse_address(text)
    if parsed:
        street, num, cross, cross_num = parsed
        a, b = f"{street} {num}", f"{cross} {cross_num}"
        label = f"{a} con {b}"
        try:
            point = _closest(_street_lines(a), _street_lines(b))
            if point and inside(*point):
                return {"lat": point[0], "lng": point[1], "label": label, "exact": True}
        except requests.RequestException:
            pass
        try:
            point = _overpass_cross(a, b)
            if point and inside(*point):
                return {"lat": point[0], "lng": point[1], "label": label, "exact": True}
        except (requests.RequestException, ValueError):
            pass
    # Búsqueda general (lugares, barrios, calles sin número)
    clean = re.sub(r"#|n°|no\.", " ", text, flags=re.IGNORECASE)
    for query in (f"{clean}, Barranquilla", clean):
        try:
            results = _nominatim({"q": query, "limit": 1})
        except requests.RequestException:
            continue
        if results:
            lat, lng = float(results[0]["lat"]), float(results[0]["lon"])
            if inside(lat, lng):
                name = results[0].get("display_name", "").split(", Localidad")[0]
                return {"lat": lat, "lng": lng, "label": name[:120], "exact": False}
    return None


@bp.get("/geocode")
def geocode_route():
    q = (request.args.get("q") or "").strip()
    if not 3 <= len(q) <= 160:
        raise ApiError("Escribe una dirección de 3 a 160 caracteres.", 400)
    key = _plain(q)
    result = _cache.get(key)
    if result is None:
        finder = current_app.config.get("GEOCODER", geocode)
        result = finder(q)
        if result:  # solo se guardan los aciertos (un fallo de red no queda grabado)
            _cache[key] = result
            if len(_cache) > 500:
                _cache.pop(next(iter(_cache)))
    if not result:
        raise ApiError("No encontramos esa dirección en Barranquilla. Revísala o marca el punto en el mapa.", 404)
    return jsonify(result)
