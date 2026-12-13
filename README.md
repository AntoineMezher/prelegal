# prelegal
A platform for drafting common legal agreements

> **🚧 Status: work in progress**
>
> This project is under active development and is not ready for use yet.
> The first complete version is expected by **19 December 2026**.

## Run

Requires Docker. Put secrets in `.env` (see `.env.example`), then:

| OS | Start | Stop |
|---|---|---|
| Windows | `scripts/start-windows.ps1` | `scripts/stop-windows.ps1` |
| Mac | `scripts/start-mac.sh` | `scripts/stop-mac.sh` |
| Linux | `scripts/start-linux.sh` | `scripts/stop-linux.sh` |

The app runs at http://localhost:8000. The SQLite database is temporary: it is recreated every time the app starts.

## Layout

- `frontend/`: Next.js, built as static files (`npm run build` writes `frontend/out/`).
- `backend/`: FastAPI (uv project). Serves the built frontend and the API under `/api`.
- `templates/`, `catalog.json`: the legal document templates.

API so far: `GET /api/health`, `POST /api/auth/signup`, `POST /api/auth/signin` (credential check only; no sessions yet).

## Develop

```powershell
cd frontend; npm run build          # build the frontend once
cd ../backend; uv run pytest         # backend tests
uv run uvicorn app.main:create_app --factory --reload   # http://localhost:8000
```
