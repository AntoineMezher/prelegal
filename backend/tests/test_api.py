"""Integration tests: the full app through HTTP, with a temp database and static dir."""

from fastapi.testclient import TestClient

from app.main import create_app

ALICE = {"email": "alice@example.com", "password": "secret123"}


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_root_serves_the_static_frontend(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "Prelegal test page" in response.text


def test_signup_returns_the_new_user_without_the_password(client):
    response = client.post("/api/auth/signup", json=ALICE)
    assert response.status_code == 201
    assert response.json() == {"id": 1, "email": "alice@example.com"}


def test_signup_lowercases_the_email(client):
    response = client.post("/api/auth/signup", json={**ALICE, "email": "Alice@Example.com"})
    assert response.json()["email"] == "alice@example.com"


def test_duplicate_signup_is_rejected_case_insensitively(client):
    client.post("/api/auth/signup", json=ALICE)
    response = client.post("/api/auth/signup", json={**ALICE, "email": "ALICE@example.com"})
    assert response.status_code == 409


def test_signup_rejects_an_invalid_email(client):
    response = client.post("/api/auth/signup", json={**ALICE, "email": "not-an-email"})
    assert response.status_code == 422


def test_signup_rejects_a_short_password(client):
    response = client.post("/api/auth/signup", json={**ALICE, "password": "short"})
    assert response.status_code == 422


def test_signin_with_correct_credentials(client):
    client.post("/api/auth/signup", json=ALICE)
    response = client.post("/api/auth/signin", json={**ALICE, "email": "Alice@Example.com"})
    assert response.status_code == 200
    assert response.json() == {"id": 1, "email": "alice@example.com"}


def test_signin_with_wrong_password(client):
    client.post("/api/auth/signup", json=ALICE)
    response = client.post("/api/auth/signin", json={**ALICE, "password": "wrong-pass"})
    assert response.status_code == 401


def test_signin_with_unknown_email(client):
    response = client.post("/api/auth/signin", json=ALICE)
    assert response.status_code == 401


def test_signup_starts_a_session(client):
    response = client.post("/api/auth/signup", json=ALICE)
    assert "httponly" in response.headers["set-cookie"].lower()
    assert client.get("/api/auth/me").json() == {"id": 1, "email": "alice@example.com"}


def test_me_without_a_session_is_401(client):
    assert client.get("/api/auth/me").status_code == 401


def test_sign_up_sign_out_and_sign_back_in(client):
    client.post("/api/auth/signup", json=ALICE)

    assert client.post("/api/auth/signout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401

    assert client.post("/api/auth/signin", json=ALICE).status_code == 200
    assert client.get("/api/auth/me").json()["email"] == "alice@example.com"


def test_signed_out_token_no_longer_works(client):
    client.post("/api/auth/signup", json=ALICE)
    token = client.cookies["prelegal_session"]
    client.post("/api/auth/signout")
    client.cookies.set("prelegal_session", token)
    assert client.get("/api/auth/me").status_code == 401


def test_restart_recreates_the_database(settings):
    with TestClient(create_app(settings)) as first_run:
        assert first_run.post("/api/auth/signup", json=ALICE).status_code == 201

    with TestClient(create_app(settings)) as second_run:
        assert second_run.post("/api/auth/signin", json=ALICE).status_code == 401
