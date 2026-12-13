from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from . import auth
from .config import Settings, load_settings
from .db import reset_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # The database is temporary: it is recreated from scratch every time the app starts.
    reset_db(app.state.settings.db_path)
    yield


def create_app(settings: Settings | None = None) -> FastAPI:
    """App factory. Run with: uvicorn app.main:create_app --factory"""
    settings = settings or load_settings()
    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.state.settings = settings

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(auth.router)
    # Mounted last so the /api routes above take precedence over the static frontend.
    app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="frontend")
    return app
