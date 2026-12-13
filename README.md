# prelegal
A platform for drafting common legal agreements by chatting with an AI assistant.

Sign up, describe what you need, and the assistant picks one of 11 Common Paper agreements and fills in its Cover Page.
Drafts are saved to your history and download as PDF. Every document is a draft, subject to legal review.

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
- `backend/`: FastAPI (uv project). Serves the built frontend and the API under `/api`:
  auth (cookie sessions), templates, chat (OpenRouter `openrouter/free` with Structured Outputs) and saved documents.
- `templates/`, `catalog.json`: the Common Paper templates. The backend parses them into Cover Page fields and clauses.

## Develop

```powershell
cd backend; uv run uvicorn app.main:create_app --factory --reload --env-file ../.env   # API on :8000
cd frontend; npm run dev             # UI on :3000, proxies /api to :8000
cd backend; uv run pytest            # backend tests
cd frontend; npm test                # frontend unit tests
```
