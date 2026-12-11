# One image: the built frontend, served by the backend. Build context is this folder (app/).
#   docker build -t docprep .

FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The bundled UI talks to the backend. Add ?provider=mock to the URL for the scripted demo.
ENV VITE_PROVIDER=backend
RUN npm run build

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.11.6 /uv /usr/local/bin/uv
WORKDIR /app
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev && rm -rf /root/.cache
COPY backend/docprep ./docprep
COPY backend/dev ./dev
COPY --from=web /web/dist ./static
RUN useradd --create-home docprep
USER docprep
ENV PATH=/app/.venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    DOCPREP_STATIC_DIR=/app/static \
    HOST=0.0.0.0 \
    PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn docprep.main:app --host \"$HOST\" --port \"$PORT\""]
