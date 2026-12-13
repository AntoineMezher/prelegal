"""Chat tests. The LLM is replaced by a fake that records the prompt and returns a scripted turn."""

import pytest

from app import ai
from app.chat import get_completer

HELLO = [{"role": "user", "content": "I need an NDA with Beta LLC"}]


class FakeModel:
    def __init__(self, **turn):
        self.turn = ai.AssistantTurn(
            reply=turn.get("reply", "ok"),
            document_id=turn.get("document_id"),
            field_updates=turn.get("field_updates", []),
            party_updates=turn.get("party_updates", []),
        )
        self.messages = None

    def __call__(self, messages):
        self.messages = messages
        return self.turn


@pytest.fixture
def fake_model(client):
    def use(**turn):
        model = FakeModel(**turn)
        client.app.dependency_overrides[get_completer] = lambda: model
        return model

    return use


def chat(client, messages=HELLO, draft=None):
    return client.post("/api/chat", json={"draft": draft or {}, "messages": messages})


def test_chat_returns_reply_and_chosen_document(client, fake_model):
    fake_model(reply="Happy to help with an NDA.", document_id="mutual-nda")
    response = chat(client)
    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Happy to help with an NDA."
    assert body["draft"]["document_id"] == "mutual-nda"


def test_chat_applies_field_and_party_updates(client, fake_model):
    fake_model(
        document_id="mutual-nda",
        field_updates=[{"name": "governing_law", "value": " Delaware "}, {"name": "Not A Field", "value": "x"}],
        party_updates=[{"party": 2, "company": "Beta LLC", "name": None, "title": "", "notice_address": None}],
    )
    draft = chat(client).json()["draft"]
    assert draft["fields"] == {"Governing Law": "Delaware"}
    assert draft["parties"][1] == {"company": "Beta LLC", "name": "", "title": "", "notice_address": ""}


def test_blank_updates_do_not_erase_known_values(client, fake_model):
    fake_model(
        field_updates=[{"name": "Purpose", "value": ""}],
        party_updates=[{"party": 1, "company": "", "name": None, "title": None, "notice_address": None}],
    )
    start = {
        "document_id": "mutual-nda",
        "fields": {"Purpose": "Exploring a deal"},
        "parties": [{"company": "Acme"}, {}],
    }
    draft = chat(client, draft=start).json()["draft"]
    assert draft["fields"] == {"Purpose": "Exploring a deal"}
    assert draft["parties"][0]["company"] == "Acme"


def test_unknown_document_id_is_ignored(client, fake_model):
    fake_model(document_id="employment-contract")
    assert chat(client).json()["draft"]["document_id"] is None


def test_prompt_lists_documents_and_the_current_draft(client, fake_model):
    model = fake_model()
    start = {"document_id": "mutual-nda", "fields": {"Purpose": "Exploring a deal"}}
    chat(client, draft=start)
    system = model.messages[0]
    assert system["role"] == "system"
    assert "- mutual-nda: Mutual Non-Disclosure Agreement." in system["content"]
    assert "- Purpose: Exploring a deal" in system["content"]
    assert "- Governing Law: (missing)" in system["content"]
    assert model.messages[1:] == HELLO


def test_only_recent_history_is_sent(client, fake_model):
    model = fake_model()
    messages = [{"role": "user", "content": f"message {i}"} for i in range(30)]
    chat(client, messages=messages)
    assert len(model.messages) == 1 + 20
    assert model.messages[-1]["content"] == "message 29"


def test_ai_failure_is_a_502_with_a_clear_message(client):
    def broken(messages):
        raise ai.AIUnavailable("rate limited")

    client.app.dependency_overrides[get_completer] = lambda: broken
    response = chat(client)
    assert response.status_code == 502
    assert response.json()["detail"] == "The AI assistant is unavailable right now. Please try again."


def test_chat_needs_at_least_one_message(client):
    assert chat(client, messages=[]).status_code == 422
