"""The parser service's HTTP API: text in, pairs out (ADR-0005, ADR-0006)."""

import threading
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from dataclasses import asdict

from fastapi import FastAPI

from extraction import PairExtractor
from parser.schemas import HealthResponse, ParsedPair, ParseRequest, ParseResponse


class ParserApp:
    """Builds the FastAPI application that serves ``/parse`` and ``/health``.

    The GiNZA model is loaded once, at startup, because loading takes seconds. Uvicorn
    only accepts requests after startup, so a successful ``/health`` means the model is
    ready.

    :param load_extractor: Builds the pair extractor; called once at startup. Tests pass
        one that returns an already loaded extractor.
    """

    def __init__(self, load_extractor: Callable[[], PairExtractor] = PairExtractor.load) -> None:
        self._load_extractor = load_extractor
        self._extractor: PairExtractor | None = None
        # spaCy does not promise that one pipeline is safe to call from several threads
        # at once, and FastAPI runs sync endpoints in a thread pool. Parsing is CPU-bound,
        # so the service scales with processes/replicas, not threads.
        self._lock = threading.Lock()

    def build(self) -> FastAPI:
        """Create the application.

        :return: A FastAPI app, ready to be served by uvicorn.
        """
        app = FastAPI(title="Parser service", lifespan=self._lifespan)
        app.add_api_route("/parse", self.parse, methods=["POST"], response_model=ParseResponse)
        app.add_api_route("/health", self.health, methods=["GET"], response_model=HealthResponse)
        return app

    def parse(self, request: ParseRequest) -> ParseResponse:
        """Find every pair in a text.

        :param request: The text to parse. Longer than
            :data:`~parser.schemas.MAX_TEXT_LENGTH` is rejected with 422 before this runs.
        :return: The pairs, with offsets into the text in UTF-16 code units.
        """
        with self._lock:
            pairs = self._extractor.extract(request.text)
        return ParseResponse(pairs=[ParsedPair(**asdict(pair)) for pair in pairs])

    def health(self) -> HealthResponse:
        """Report that the service is up and its model is loaded.

        :return: An ``ok`` status.
        """
        return HealthResponse()

    @asynccontextmanager
    async def _lifespan(self, app: FastAPI) -> AsyncIterator[None]:
        """Load the extractor before the app starts accepting requests.

        :param app: The application starting up.
        :return: Nothing; control returns to the app until shutdown.
        """
        self._extractor = self._load_extractor()
        yield
