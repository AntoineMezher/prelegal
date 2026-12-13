"""A signed-in user's saved documents: the draft plus the chat that produced it."""

import json
import sqlite3

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .auth import CurrentUser
from .chat import ChatMessage, Draft
from .db import Db
from .templates import Template, Templates

router = APIRouter(prefix="/api/documents", tags=["documents"])


class SaveRequest(BaseModel):
    draft: Draft
    messages: list[ChatMessage]


class DocumentSummary(BaseModel):
    id: int
    title: str
    document_id: str | None
    updated_at: str


class SavedDocument(DocumentSummary):
    draft: Draft
    messages: list[ChatMessage]


def title_for(draft: Draft, templates: dict[str, Template]) -> str:
    """e.g. "Cloud Service Agreement - Globex Corp & Acme Cloud Inc"."""
    template = templates.get(draft.document_id or "")
    name = template.name if template else "Untitled document"
    companies = [p.company for p in draft.parties if p.company]
    return f"{name} - {' & '.join(companies)}" if companies else name


def stored_columns(body: SaveRequest, templates: dict[str, Template]) -> tuple[str, str | None, str, str]:
    """The title, document_id, draft and messages columns for a save."""
    messages = json.dumps([m.model_dump() for m in body.messages])
    return title_for(body.draft, templates), body.draft.document_id, body.draft.model_dump_json(), messages


def owned_document(db: sqlite3.Connection, document_id: int, user_id: int) -> SavedDocument:
    row = db.execute("SELECT * FROM documents WHERE id = ? AND user_id = ?", (document_id, user_id)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    return SavedDocument(
        id=row["id"],
        title=row["title"],
        document_id=row["document_id"],
        updated_at=row["updated_at"],
        draft=Draft.model_validate_json(row["draft"]),
        messages=json.loads(row["messages"]),
    )


@router.get("")
def list_documents(db: Db, user: CurrentUser) -> list[DocumentSummary]:
    rows = db.execute(
        "SELECT id, title, document_id, updated_at FROM documents WHERE user_id = ? ORDER BY updated_at DESC, id DESC",
        (user.id,),
    ).fetchall()
    return [DocumentSummary(**row) for row in rows]


@router.post("", status_code=201)
def create_document(body: SaveRequest, db: Db, user: CurrentUser, templates: Templates) -> SavedDocument:
    cursor = db.execute(
        "INSERT INTO documents (user_id, title, document_id, draft, messages) VALUES (?, ?, ?, ?, ?)",
        (user.id, *stored_columns(body, templates)),
    )
    return owned_document(db, cursor.lastrowid, user.id)


@router.get("/{document_id}")
def get_document(document_id: int, db: Db, user: CurrentUser) -> SavedDocument:
    return owned_document(db, document_id, user.id)


@router.put("/{document_id}")
def update_document(
    document_id: int, body: SaveRequest, db: Db, user: CurrentUser, templates: Templates
) -> SavedDocument:
    owned_document(db, document_id, user.id)
    db.execute(
        "UPDATE documents SET title = ?, document_id = ?, draft = ?, messages = ?, updated_at = CURRENT_TIMESTAMP "
        "WHERE id = ?",
        (*stored_columns(body, templates), document_id),
    )
    return owned_document(db, document_id, user.id)
