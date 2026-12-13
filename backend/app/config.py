import os
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    db_path: Path
    static_dir: Path
    templates_dir: Path
    catalog_path: Path


def load_settings() -> Settings:
    """Reads paths from env vars; the defaults suit both a repo checkout and the Docker image."""
    return Settings(
        db_path=Path(os.getenv("PRELEGAL_DB_PATH", REPO_ROOT / "backend" / "data" / "prelegal.db")),
        static_dir=Path(os.getenv("PRELEGAL_STATIC_DIR", REPO_ROOT / "frontend" / "out")),
        templates_dir=REPO_ROOT / "templates",
        catalog_path=REPO_ROOT / "catalog.json",
    )
