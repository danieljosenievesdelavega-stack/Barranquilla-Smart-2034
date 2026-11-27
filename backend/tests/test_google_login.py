"""Inicio de sesión con Google (Google Cloud Console + verificación en el backend)."""


def configure(app, info, issued):
    app.config["GOOGLE_CLIENT_ID"] = "demo.apps.googleusercontent.com"
    app.config["GOOGLE_TOKEN_VERIFIER"] = lambda cred, cid: info if cid == "demo.apps.googleusercontent.com" else None
    app.config["GOOGLE_SESSION_ISSUER"] = lambda email, name, pic: issued.append((email, name)) or "hash-123"


def test_valid_google_token_returns_login_token(app, client):
    issued = []
    configure(app, {"email": "Ana@Gmail.com", "email_verified": True, "name": "Ana"}, issued)
    resp = client.post("/api/auth/google", json={"credential": "x" * 40})
    assert resp.status_code == 200
    assert resp.get_json() == {"token_hash": "hash-123", "email": "ana@gmail.com"}
    assert issued == [("ana@gmail.com", "Ana")]


def test_invalid_google_token_is_rejected(app, client):
    issued = []
    configure(app, None, issued)
    assert client.post("/api/auth/google", json={"credential": "x" * 40}).status_code == 401
    assert issued == []


def test_unverified_email_is_rejected(app, client):
    issued = []
    configure(app, {"email": "ana@gmail.com", "email_verified": False}, issued)
    assert client.post("/api/auth/google", json={"credential": "x" * 40}).status_code == 401
    assert issued == []


def test_missing_credential_and_missing_config(app, client):
    assert client.post("/api/auth/google", json={}).status_code == 501
    configure(app, {}, [])
    assert client.post("/api/auth/google", json={}).status_code == 400


def test_nonce_must_match(app, client):
    issued = []
    configure(app, {"email": "ana@gmail.com", "email_verified": True, "nonce": "abc123"}, issued)
    assert client.post("/api/auth/google", json={"credential": "x" * 40, "nonce": "otro"}).status_code == 401
    assert client.post("/api/auth/google", json={"credential": "x" * 40, "nonce": "abc123"}).status_code == 200
