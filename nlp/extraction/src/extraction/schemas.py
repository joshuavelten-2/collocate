"""Data classes passed in and out of the extraction package."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Pair:
    """One noun + case particle + verb (or adjective), by dictionary form.

    :param noun: Dictionary form of the noun, e.g. ``泳ぎ``.
    :param particle: The case particle linking the noun to the verb, e.g. ``を``.
    :param verb: Dictionary form of the verb or adjective, e.g. ``覚える``.
    :param start: Start of the pair in the input text, in UTF-16 code units (ADR-0003).
    :param end: End of the pair (exclusive), in UTF-16 code units.
    """

    noun: str
    particle: str
    verb: str
    start: int
    end: int
