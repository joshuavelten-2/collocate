"""Request and response bodies of the parser service's HTTP API."""

from pydantic import BaseModel, Field

MAX_TEXT_LENGTH = 5_000
"""Longest text ``/parse`` accepts, in characters.

The gateway caps public requests at the same size (milestone 8); the parser enforces it
too so that it is never exposed to unbounded input, since parse time grows with text.
"""


class ParseRequest(BaseModel):
    """Body of ``POST /parse``.

    :param text: Japanese text of one or more sentences.
    """

    text: str = Field(max_length=MAX_TEXT_LENGTH)


class ParsedPair(BaseModel):
    """One pair found in the text.

    :param noun: Dictionary form of the noun, e.g. ``泳ぎ``.
    :param particle: The case particle, e.g. ``を``.
    :param verb: Dictionary form of the verb or adjective, e.g. ``学ぶ``.
    :param start: Start of the pair in the request text, in UTF-16 code units (ADR-0003).
    :param end: End of the pair (exclusive), in UTF-16 code units.
    """

    noun: str
    particle: str
    verb: str
    start: int
    end: int


class ParseResponse(BaseModel):
    """Body of the response to ``POST /parse``.

    :param pairs: Every pair in the text, in order of their nouns.
    """

    pairs: list[ParsedPair]


class HealthResponse(BaseModel):
    """Body of the response to ``GET /health``.

    :param status: Always ``ok``; the service only answers once its model is loaded.
    """

    status: str = "ok"
