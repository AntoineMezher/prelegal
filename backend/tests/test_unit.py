"""Unit tests: password hashing and the database schema, without HTTP."""

import sqlite3

import pytest

from app.auth import hash_password, verify_password
from app.db import reset_db


def test_hash_verifies_against_its_own_password():
    assert verify_password("secret123", hash_password("secret123"))


def test_wrong_password_does_not_verify():
    assert not verify_password("wrong-pass", hash_password("secret123"))


def test_same_password_hashes_differently_because_of_the_salt():
    assert hash_password("secret123") != hash_password("secret123")


def test_hash_does_not_contain_the_plaintext():
    assert "secret123" not in hash_password("secret123")


def test_reset_db_creates_users_table(db):
    columns = [row["name"] for row in db.execute("PRAGMA table_info(users)")]
    assert columns == ["id", "email", "password_hash", "created_at"]


def test_users_email_is_unique(db):
    db.execute("INSERT INTO users (email, password_hash) VALUES ('a@example.com', 'x')")
    with pytest.raises(sqlite3.IntegrityError):
        db.execute("INSERT INTO users (email, password_hash) VALUES ('a@example.com', 'y')")


def test_reset_db_wipes_existing_data(settings, db):
    db.execute("INSERT INTO users (email, password_hash) VALUES ('a@example.com', 'x')")
    db.commit()
    db.close()

    reset_db(settings.db_path)

    conn = sqlite3.connect(settings.db_path)
    assert conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0
    conn.close()
