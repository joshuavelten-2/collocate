"""Data classes passed between the pipeline's stages: read, count, load."""

from dataclasses import dataclass
from enum import StrEnum


class Register(StrEnum):
    """Whether text is written (Wikipedia) or conversational (Tatoeba).

    The values are the ones stored in the database and used by the API.
    """

    WRITTEN = "written"
    CONVERSATIONAL = "conv"


class Role(StrEnum):
    """The slot a lemma fills in a pair. Adjective predicates count as ``verb``."""

    NOUN = "noun"
    VERB = "verb"


@dataclass(frozen=True)
class SourceSentence:
    """One sentence read from a source corpus.

    :param source: Identifies the sentence for attribution, e.g. ``tatoeba:12345``.
    :param text: The sentence.
    :param register: The register of the corpus it came from.
    """

    source: str
    text: str
    register: Register


@dataclass(frozen=True)
class LemmaRow:
    """One row of the ``lemma`` table.

    :param id: Row id, assigned by the pipeline.
    :param text: Dictionary form, e.g. ``覚える``.
    :param role: Whether the lemma is counted as a noun or as a verb.
    :param freq: Number of pairs the lemma appears in, in this role.
    """

    id: int
    text: str
    role: Role
    freq: int


@dataclass(frozen=True)
class PairRow:
    """One row of the ``pair`` table.

    :param id: Row id, assigned by the pipeline.
    :param noun_id: Id of the noun's :class:`LemmaRow`.
    :param particle: The case particle, e.g. ``を``.
    :param verb_id: Id of the verb's :class:`LemmaRow`.
    :param freq: Number of times the pair occurs in the whole corpus.
    :param freq_written: Occurrences in written text.
    :param freq_conv: Occurrences in conversational text.
    :param logdice: Association score of the noun + particle with the verb.
    """

    id: int
    noun_id: int
    particle: str
    verb_id: int
    freq: int
    freq_written: int
    freq_conv: int
    logdice: float


@dataclass(frozen=True)
class ExampleRow:
    """One row of the ``example`` table: a corpus sentence containing a pair.

    :param id: Row id, assigned by the pipeline.
    :param pair_id: Id of the :class:`PairRow` the sentence is an example of.
    :param sentence: The sentence.
    :param source: Identifies the sentence for attribution, e.g. ``tatoeba:12345``.
    :param register: The register of the corpus it came from.
    :param start_offset: Start of the pair in the sentence, in UTF-16 code units.
    :param end_offset: End of the pair (exclusive), in UTF-16 code units.
    """

    id: int
    pair_id: int
    sentence: str
    source: str
    register: Register
    start_offset: int
    end_offset: int


@dataclass(frozen=True)
class CorpusTables:
    """Everything one corpus build loads into the database.

    :param lemmas: Rows of the ``lemma`` table.
    :param pairs: Rows of the ``pair`` table.
    :param examples: Rows of the ``example`` table.
    """

    lemmas: list[LemmaRow]
    pairs: list[PairRow]
    examples: list[ExampleRow]
