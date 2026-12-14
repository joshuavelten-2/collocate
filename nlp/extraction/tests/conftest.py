import pytest

from extraction import PairExtractor


@pytest.fixture(scope="session")
def extractor() -> PairExtractor:
    """One extractor for the whole session, since loading GiNZA takes seconds."""
    return PairExtractor.load()
