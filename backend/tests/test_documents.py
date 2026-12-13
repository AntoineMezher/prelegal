"""Document history: saving, listing, reopening and updating a user's documents."""

from fastapi.testclient import TestClient

from app.main import create_app

DRAFT = {
    "document_id": "cloud-service-agreement",
    "fields": {"Governing Law": "Delaware"},
    "parties": [{"company": "Globex Corp"}, {"company": "Acme Cloud Inc"}],
}
MESSAGES = [
    {"role": "assistant", "content": "Hi! What do you need?"},
    {"role": "user", "content": "A cloud service agreement with Globex."},
]


def save(client, draft=DRAFT, messages=MESSAGES):
    return client.post("/api/documents", json={"draft": draft, "messages": messages})


def test_documents_require_sign_in(client):
    assert client.get("/api/documents").status_code == 401
    assert save(client).status_code == 401


def test_saving_returns_the_document_with_a_title(signed_in):
    response = save(signed_in)
    assert response.status_code == 201
    document = response.json()
    assert document["title"] == "Cloud Service Agreement - Globex Corp & Acme Cloud Inc"
    assert document["document_id"] == "cloud-service-agreement"
    assert document["draft"]["fields"] == {"Governing Law": "Delaware"}
    assert document["messages"] == MESSAGES


def test_history_lists_documents_newest_first(signed_in):
    first = save(signed_in).json()["id"]
    second = save(signed_in, draft={"document_id": "mutual-nda"}).json()["id"]
    history = signed_in.get("/api/documents").json()
    assert [d["id"] for d in history] == [second, first]
    assert history[0]["title"] == "Mutual Non-Disclosure Agreement"
    assert "draft" not in history[0]


def test_reopen_and_update_a_document(signed_in):
    document_id = save(signed_in).json()["id"]
    reopened = signed_in.get(f"/api/documents/{document_id}").json()
    assert reopened["messages"] == MESSAGES

    changed = {**DRAFT, "fields": {"Governing Law": "New York"}}
    more = MESSAGES + [{"role": "assistant", "content": "Updated."}]
    response = signed_in.put(f"/api/documents/{document_id}", json={"draft": changed, "messages": more})
    assert response.status_code == 200
    assert signed_in.get(f"/api/documents/{document_id}").json()["draft"]["fields"] == {"Governing Law": "New York"}
    assert len(signed_in.get(f"/api/documents/{document_id}").json()["messages"]) == 3


def test_users_only_see_their_own_documents(settings):
    with TestClient(create_app(settings)) as alice, TestClient(alice.app) as bob:
        alice.post("/api/auth/signup", json={"email": "alice@example.com", "password": "secret123"})
        bob.post("/api/auth/signup", json={"email": "bob@example.com", "password": "secret123"})
        document_id = save(alice).json()["id"]

        assert bob.get("/api/documents").json() == []
        assert bob.get(f"/api/documents/{document_id}").status_code == 404
        update = {"draft": DRAFT, "messages": []}
        assert bob.put(f"/api/documents/{document_id}", json=update).status_code == 404
        assert alice.get(f"/api/documents/{document_id}").status_code == 200


def test_unknown_document_is_404(signed_in):
    assert signed_in.get("/api/documents/999").status_code == 404
