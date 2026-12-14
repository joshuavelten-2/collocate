# The parser service. Build from the uv workspace root (nlp/), since it needs the
# shared extraction package and the workspace lockfile:
#   docker build -f parser/Dockerfile nlp/
FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.15 /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH=/app/.venv/bin:$PATH
WORKDIR /app

# Third-party dependencies first (GiNZA and its model are most of the image), so code
# changes don't reinstall them. Every member's pyproject is needed to read the workspace.
COPY pyproject.toml uv.lock ./
COPY extraction/pyproject.toml extraction/
COPY parser/pyproject.toml parser/
COPY pipeline/pyproject.toml pipeline/
RUN uv sync --locked --no-dev --package parser --no-install-workspace

COPY extraction/ extraction/
COPY parser/ parser/
RUN uv sync --locked --no-dev --package parser

EXPOSE 8000
CMD ["python", "-m", "parser"]
