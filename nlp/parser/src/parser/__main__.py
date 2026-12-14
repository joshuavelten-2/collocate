"""Command line entry point: ``python -m parser`` serves the API with uvicorn."""

import os

import uvicorn

from parser.parser_app import ParserApp


class ParserServer:
    """Serves the parser API on the host and port from the environment.

    ``HOST`` defaults to ``0.0.0.0`` (reachable inside a container) and ``PORT`` to
    ``8000``.
    """

    def run(self) -> None:
        """Start serving; blocks until the server stops."""
        uvicorn.run(
            ParserApp().build(),
            host=os.environ.get("HOST", "0.0.0.0"),
            port=int(os.environ.get("PORT", "8000")),
        )


if __name__ == "__main__":
    ParserServer().run()
