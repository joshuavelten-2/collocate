"""Shared rules that turn Japanese text into pairs (noun + case particle + verb)."""

from extraction.pair_extractor import PairExtractor
from extraction.schemas import Pair

__all__ = ["Pair", "PairExtractor"]
