# Stage 1: build the Next.js frontend as static files (frontend/out).
FROM node:24-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The page reads ../templates at build time (see frontend/lib/templates.ts).
COPY templates/ /build/templates/
RUN npm run build

# Stage 2: the FastAPI backend, which also serves the static frontend.
FROM ghcr.io/astral-sh/uv:python3.13-trixie-slim
ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=0 \
    PATH="/app/backend/.venv/bin:$PATH"
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --locked --no-dev
COPY backend/app ./app
COPY --from=frontend /build/frontend/out /app/frontend/out
EXPOSE 8000
ENTRYPOINT []
CMD ["uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8000"]
