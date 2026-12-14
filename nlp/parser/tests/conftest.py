from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from extraction import PairExtractor
from parser import ParserApp


@pytest.fixture(scope="session")
def extractor() -> PairExtractor:
    """One extractor for the whole session, since loading GiNZA takes seconds."""
    return PairExtractor.load()


@pytest.fixture
def client(extractor: PairExtractor) -> Iterator[TestClient]:
    """A client for the parser API, started up (lifespan run) with the shared extractor."""
    with TestClient(ParserApp(lambda: extractor).build()) as client:
        yield client
