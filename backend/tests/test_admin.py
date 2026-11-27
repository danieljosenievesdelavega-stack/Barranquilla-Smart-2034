from conftest import auth, create_report


def patch(client, report_id, token="token-staff", **body):
    return client.patch(f"/api/admin/reports/{report_id}", json=body, headers=auth(token))


def test_citizen_cannot_use_admin(client):
    report = create_report(client)
    assert client.get("/api/admin/reports", headers=auth("token-ana")).status_code == 403
    assert patch(client, report["id"], token="token-ana", status="en_revision").status_code == 403


def test_anonymous_cannot_use_admin(client):
    assert client.get("/api/admin/reports").status_code == 401


def test_staff_sees_author_email(client):
    create_report(client)
    data = client.get("/api/admin/reports", headers=auth("token-staff")).get_json()
    assert data[0]["author_email"] == "ana@example.com"


def test_full_flow_and_history(client):
    r = create_report(client)
    assert patch(client, r["id"], status="en_revision").status_code == 200
    resp = patch(client, r["id"], status="asignado")
    assert resp.status_code == 200
    assert resp.get_json()["department"] == "Infraestructura Vial"  # sugerida por la categoría
    assert patch(client, r["id"], status="en_atencion").status_code == 200
    resp = patch(client, r["id"], status="resuelto", note="Se tapó el hueco.")
    body = resp.get_json()
    assert resp.status_code == 200 and body["resolved_at"]
    assert [t["to_status"] for t in body["timeline"]] == [
        "recibido", "en_revision", "asignado", "en_atencion", "resuelto"
    ]
    stats = client.get("/api/stats").get_json()
    assert stats["resolved"] == 1 and stats["resolved_pct"] == 100.0
    assert [c["name"] for c in stats["avg_hours_by_category"]] == ["Vías"]
    assert stats["avg_hours_by_category"][0]["hours"] >= 0


def test_cannot_skip_states(client):
    r = create_report(client)
    resp = patch(client, r["id"], status="resuelto", note="ok")
    assert resp.status_code == 400
    assert "No se puede pasar" in resp.get_json()["error"]


def test_note_required_to_reject(client):
    r = create_report(client)
    assert patch(client, r["id"], status="rechazado").status_code == 400
    assert patch(client, r["id"], status="rechazado", note="   ").status_code == 400
    assert patch(client, r["id"], status="rechazado", note="Reporte duplicado").status_code == 200


def test_final_states_cannot_change(client):
    r = create_report(client)
    patch(client, r["id"], status="rechazado", note="Duplicado")
    assert patch(client, r["id"], status="en_revision").status_code == 400


def test_assign_to_other_department(client):
    r = create_report(client)
    patch(client, r["id"], status="en_revision")
    resp = patch(client, r["id"], status="asignado", department_id=2)
    assert resp.get_json()["department"] == "Alumbrado Público"
    r2 = create_report(client, title="Otro reporte de prueba")
    patch(client, r2["id"], status="en_revision")
    assert patch(client, r2["id"], status="asignado", department_id=999).status_code == 400


def test_unknown_fields_rejected(client):
    r = create_report(client)
    assert patch(client, r["id"], status="en_revision", user_id="x").status_code == 400
