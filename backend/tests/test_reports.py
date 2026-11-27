import io

from conftest import auth, create_report, jpeg_bytes, valid_form


def test_health(client):
    assert client.get("/api/health").get_json() == {"status": "ok"}


def test_public_pages_do_not_require_login(client):
    for url in ["/api/reports", "/api/stats", "/api/meta"]:
        assert client.get(url).status_code == 200


def test_create_requires_login(client):
    resp = client.post("/api/reports", data=valid_form())
    assert resp.status_code == 401


def test_invalid_token_is_rejected(client):
    resp = client.post("/api/reports", data=valid_form(), headers=auth("token-falso"))
    assert resp.status_code == 401


def test_create_report_starts_as_recibido(client):
    report = create_report(client)
    assert report["status"] == "recibido"
    assert report["timeline"][0]["to_status"] == "recibido"


def test_public_views_hide_author(client):
    report = create_report(client)
    listed = client.get("/api/reports").get_json()[0]
    detail = client.get(f"/api/reports/{report['id']}").get_json()
    for data in (listed, detail):
        text = str(data)
        assert "ana@example.com" not in text
        assert "user_id" not in data and "author_email" not in data
    assert "changed_by" not in str(detail["timeline"])


def test_rejects_coordinates_outside_barranquilla(client):
    resp = client.post("/api/reports", data=valid_form(latitude="4.71", longitude="-74.07"), headers=auth("token-ana"))
    assert resp.status_code == 400
    assert "latitude" in resp.get_json()["details"]


def test_rejects_unknown_category_and_locality(client):
    r1 = client.post("/api/reports", data=valid_form(category="nada"), headers=auth("token-ana"))
    r2 = client.post("/api/reports", data=valid_form(locality="Bogotá"), headers=auth("token-ana"))
    assert r1.status_code == 400 and r2.status_code == 400


def test_cannot_inject_status_or_owner(client):
    resp = client.post(
        "/api/reports", data=valid_form(status="resuelto", user_id="otro"), headers=auth("token-ana")
    )
    assert resp.status_code == 400


def test_photo_is_cleaned_and_uploaded(client, uploads):
    data = valid_form()
    data["photo"] = (io.BytesIO(jpeg_bytes()), "foto.jpg")
    resp = client.post("/api/reports", data=data, headers=auth("token-ana"), content_type="multipart/form-data")
    assert resp.status_code == 201
    assert len(uploads) == 1
    path, content = uploads[0]
    assert path.startswith("reports/") and path.endswith(".jpg")
    assert content.startswith(b"\xff\xd8\xff")
    assert resp.get_json()["photo_url"].endswith(path)


def test_fake_photo_is_rejected(client, uploads):
    data = valid_form()
    data["photo"] = (io.BytesIO(b"<script>alert(1)</script>"), "foto.jpg")
    resp = client.post("/api/reports", data=data, headers=auth("token-ana"), content_type="multipart/form-data")
    assert resp.status_code == 400
    assert uploads == []


def test_my_reports_only_returns_own(client):
    create_report(client, "token-ana")
    create_report(client, "token-beto", title="Poste de luz apagado")
    mine = client.get("/api/me/reports", headers=auth("token-beto")).get_json()
    assert [r["title"] for r in mine] == ["Poste de luz apagado"]


def test_rate_limit(client):
    for i in range(5):
        create_report(client, title=f"Reporte número {i}")
    resp = client.post("/api/reports", data=valid_form(), headers=auth("token-ana"))
    assert resp.status_code == 429


def test_new_users_are_citizens(client):
    me = client.get("/api/me", headers=auth("token-ana")).get_json()
    assert me["role"] == "citizen"


def test_filters(client):
    create_report(client, category="vias")
    create_report(client, category="alumbrado", title="Lámpara dañada", locality="Suroriente")
    assert len(client.get("/api/reports?category=alumbrado").get_json()) == 1
    assert len(client.get("/api/reports?locality=Suroriente").get_json()) == 1
    assert client.get("/api/reports?status=inventado").status_code == 400
