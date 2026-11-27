"""Búsqueda de direcciones."""
from app.routes import geo


def test_parse_grid_addresses():
    assert geo.parse_address("Calle 72 # 54-30") == ("Calle", "72", "Carrera", "54")
    assert geo.parse_address("cra 46B #84-10") == ("Carrera", "46B", "Calle", "84")
    assert geo.parse_address("Cl. 30 No. 1-20") == ("Calle", "30", "Carrera", "1")
    assert geo.parse_address("Estadio Metropolitano") is None


def test_geocode_route_uses_finder_and_validates(app, client):
    app.config["GEOCODER"] = lambda q: {"lat": 10.99, "lng": -74.8, "label": q, "exact": True} if "72" in q else None
    ok = client.get("/api/geocode?q=Calle 72 %23 54-30").get_json()
    assert ok["lat"] == 10.99 and ok["exact"] is True
    assert client.get("/api/geocode?q=zz").status_code == 400
    assert client.get("/api/geocode?q=lugar inexistente").status_code == 404


def test_closest_point_between_streets():
    a = [[[-74.80, 10.99], [-74.79, 11.00]]]
    b = [[[-74.795, 10.9952], [-74.78, 10.98]]]
    point = geo._closest(a, b)
    assert point and abs(point[0] - 10.995) < 0.001
