"""The drafting chat: turns a conversation into a filled-in document draft."""

from collections.abc import Callable
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from . import ai
from .auth import current_user
from .templates import Template, Templates

# Only the most recent messages are sent to the model, to keep requests small.
HISTORY_LIMIT = 20
MESSAGE_MAX_CHARS = 4000


class Party(BaseModel):
    company: str = ""
    name: str = ""
    title: str = ""
    notice_address: str = ""


class Draft(BaseModel):
    """The document being drafted. The browser keeps it and sends it with every message."""

    document_id: str | None = None
    fields: dict[str, str] = {}
    parties: tuple[Party, Party] = (Party(), Party())


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MESSAGE_MAX_CHARS)


class ChatRequest(BaseModel):
    draft: Draft
    messages: list[ChatMessage] = Field(min_length=1)


class ChatResponse(BaseModel):
    reply: str
    draft: Draft


def get_completer() -> Callable[[list[dict[str, str]]], ai.AssistantTurn]:
    """The LLM call, as a dependency so tests can replace it."""
    return ai.complete


Completer = Annotated[Callable[[list[dict[str, str]]], ai.AssistantTurn], Depends(get_completer)]
router = APIRouter(prefix="/api", tags=["chat"])


def describe_draft(draft: Draft, template: Template) -> str:
    fields = "\n".join(f"- {name}: {draft.fields.get(name) or '(missing)'}" for name in template.fields)
    parties = "\n".join(
        f"- Party {i} ({role}): company={p.company or '(missing)'}, signatory name={p.name or '(missing)'}, "
        f"title={p.title or '(missing)'}, notice address={p.notice_address or '(missing)'}"
        for i, (role, p) in enumerate(zip(template.roles, draft.parties), start=1)
    )
    return f"The user is drafting a {template.name}.\nCover Page fields:\n{fields}\nParties:\n{parties}"


def system_prompt(draft: Draft, templates: dict[str, Template]) -> str:
    catalog = "\n".join(
        f"- {t.id}: {t.name} (party 1: {t.roles[0]}, party 2: {t.roles[1]}). {t.description}"
        for t in templates.values()
    )
    template = templates.get(draft.document_id or "")
    if template:
        task = describe_draft(draft, template)
    else:
        task = (
            "No document has been chosen yet. First find out which document the user needs, and set "
            "document_id as soon as it is clear. If they ask for a document that is not in the list, "
            "explain that you cannot draft it and suggest the closest document from the list."
        )
    return f"""You are Prelegal's legal drafting assistant. Through a friendly conversation you help the user \
fill in the Cover Page of a standard legal agreement.

Documents you can draft (document_id: name. description):
{catalog}

{task}

Rules:
- Ask about one or two missing items at a time, in plain language, and briefly explain a term if it may be unfamiliar.
- Saving values: mentioning a value in your reply does NOT save it. Every value the user has given in this \
conversation that is still (missing) above, or that they want changed, must go into field_updates (using the \
exact field name) or party_updates (party 1 or 2). Write values as they should appear on the Cover Page.
- Never invent values. If something is unclear, ask.
- When nothing is missing, tell the user the document is ready to download as a PDF and offer to change anything.
- Write the reply as short plain text with no markdown. Today's date is {date.today():%B %d, %Y}."""


def field_key(name: str) -> str:
    """Compares field names loosely: the model may write "governing_law" for "Governing Law"."""
    return " ".join(name.replace("_", " ").replace("-", " ").lower().split())


def apply_turn(draft: Draft, turn: ai.AssistantTurn, templates: dict[str, Template]) -> Draft:
    """Merges the model's updates into the draft, keeping only known documents and fields.
    Blank values mean "unknown" and never overwrite what the user already gave."""
    document_id = turn.document_id if turn.document_id in templates else draft.document_id
    known = {field_key(name): name for name in templates[document_id].fields} if document_id else {}
    fields = {name: value for name, value in draft.fields.items() if field_key(name) in known}
    for update in turn.field_updates:
        name = known.get(field_key(update.name))
        if name and update.value.strip():
            fields[name] = update.value.strip()
    parties = list(draft.parties)
    for update in turn.party_updates:
        if update.party in (1, 2):
            changes = {k: v.strip() for k, v in update.model_dump(exclude={"party"}).items() if v and v.strip()}
            parties[update.party - 1] = parties[update.party - 1].model_copy(update=changes)
    return Draft(document_id=document_id, fields=fields, parties=(parties[0], parties[1]))


@router.post("/chat", dependencies=[Depends(current_user)])
def chat(body: ChatRequest, templates: Templates, complete: Completer) -> ChatResponse:
    messages = [{"role": "system", "content": system_prompt(body.draft, templates)}]
    messages += [m.model_dump() for m in body.messages[-HISTORY_LIMIT:]]
    try:
        turn = complete(messages)
    except ai.AIUnavailable:
        raise HTTPException(status_code=502, detail="The AI assistant is unavailable right now. Please try again.")
    # Capped so the reply, sent back in later requests, always passes ChatMessage validation.
    reply = turn.reply[:MESSAGE_MAX_CHARS]
    return ChatResponse(reply=reply, draft=apply_turn(body.draft, turn, templates))
