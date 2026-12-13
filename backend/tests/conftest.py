import pytest
from fastapi.testclient import TestClient

from app.config import REPO_ROOT, Settings
from app.db import connect, reset_db
from app.main import create_app


@pytest.fixture
def settings(tmp_path):
    """Isolated paths per test: a temp database and a stand-in static frontend. Uses the real templates."""
    static_dir = tmp_path / "static"
    static_dir.mkdir()
    (static_dir / "index.html").write_text("<html>Prelegal test page</html>")
    return Settings(
        db_path=tmp_path / "test.db",
        static_dir=static_dir,
        templates_dir=REPO_ROOT / "templates",
        catalog_path=REPO_ROOT / "catalog.json",
    )


@pytest.fixture
def client(settings):
    # Entering the with block runs the app's lifespan, which creates a fresh database.
    with TestClient(create_app(settings)) as test_client:
        yield test_client


@pytest.fixture
def db(settings):
    reset_db(settings.db_path)
    conn = connect(settings.db_path)
    yield conn
    conn.close()
