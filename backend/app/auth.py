import hashlib
import hmac
import os
import secrets
import sqlite3
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field

from .db import Db

# scrypt cost parameters: about 16 MB of memory per hash.
SCRYPT_N, SCRYPT_R, SCRYPT_P = 2**14, 8, 1
SESSION_COOKIE = "prelegal_session"


def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P)


def hash_password(password: str) -> str:
    """Returns "salt$hash" in hex, with a random 16-byte salt."""
    salt = os.urandom(16)
    return f"{salt.hex()}${_scrypt(password, salt).hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt_hex, hash_hex = stored.split("$")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt_hex)), bytes.fromhex(hash_hex))


def _token_hash(token: str) -> str:
    # Only a hash of the session token is stored, so a leaked database cannot be used to sign in.
    return hashlib.sha256(token.encode()).hexdigest()


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class SigninRequest(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class UserOut(BaseModel):
    id: int
    email: str


def start_session(db: sqlite3.Connection, response: Response, user_id: int) -> None:
    token = secrets.token_urlsafe(32)
    db.execute("INSERT INTO sessions (token_hash, user_id) VALUES (?, ?)", (_token_hash(token), user_id))
    response.set_cookie(SESSION_COOKIE, token, httponly=True, samesite="lax")


# The session cookie's value, or None when it is not sent.
SessionToken = Annotated[str | None, Cookie(alias=SESSION_COOKIE)]


def current_user(db: Db, token: SessionToken = None) -> UserOut:
    """FastAPI dependency: the signed-in user, from the session cookie, or a 401."""
    row = None
    if token:
        row = db.execute(
            "SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id "
            "WHERE sessions.token_hash = ?",
            (_token_hash(token),),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail="Please sign in.")
    return UserOut(**row)


CurrentUser = Annotated[UserOut, Depends(current_user)]
router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/signup", status_code=201)
def signup(body: SignupRequest, db: Db, response: Response) -> UserOut:
    email = body.email.lower()
    try:
        cursor = db.execute(
            "INSERT INTO users (email, password_hash) VALUES (?, ?)",
            (email, hash_password(body.password)),
        )
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    start_session(db, response, cursor.lastrowid)
    return UserOut(id=cursor.lastrowid, email=email)


@router.post("/signin")
def signin(body: SigninRequest, db: Db, response: Response) -> UserOut:
    row = db.execute(
        "SELECT id, email, password_hash FROM users WHERE email = ?", (body.email.lower(),)
    ).fetchone()
    if row is None or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    start_session(db, response, row["id"])
    return UserOut(id=row["id"], email=row["email"])


@router.post("/signout", status_code=204)
def signout(db: Db, response: Response, token: SessionToken = None) -> None:
    if token:
        db.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(token),))
    response.delete_cookie(SESSION_COOKIE)


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return user
