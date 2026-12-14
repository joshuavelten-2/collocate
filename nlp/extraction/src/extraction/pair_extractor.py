"""Rules that turn Japanese text into pairs, using GiNZA's dependency parse.

The corpus pipeline and the parser service both use this class, so corpus and input
are paired identically (ADR-0005).
"""

import spacy
from spacy.language import Language
from spacy.tokens import Token

from extraction.schemas import Pair
from extraction.utf16_offsets import Utf16Offsets


class PairExtractor:
    """Finds every pair in a text.

    A pair is taken from each token that is an argument (``obj``, ``obl``, ``iobj``,
    ``nsubj``) of a verb or adjective and has a case particle child.

    :param nlp: A loaded GiNZA pipeline. Loading one takes seconds, so build the
        extractor once and reuse it.
    """

    ARGUMENT_LABELS = frozenset({"obj", "obl", "iobj", "nsubj"})
    PREDICATE_POS = frozenset({"VERB", "ADJ"})
    CASE_PARTICLES = frozenset({"を", "に", "が", "で", "と", "から", "まで", "へ"})

    def __init__(self, nlp: Language) -> None:
        self._nlp = nlp

    @classmethod
    def load(cls, model: str = "ja_ginza") -> "PairExtractor":
        """Build an extractor with a freshly loaded GiNZA model.

        :param model: Name of the installed spaCy model to load.
        :return: A ready-to-use extractor.
        """
        return cls(spacy.load(model))

    def extract(self, text: str) -> list[Pair]:
        """Find every pair in a text.

        :param text: Japanese text of one or more sentences.
        :return: The pairs, in order of their nouns, with offsets into ``text`` in
            UTF-16 code units.
        """
        offsets = Utf16Offsets(text)
        pairs = []
        for token in self._nlp(text):
            particle = self._case_particle(token)
            if particle is None:
                continue
            verb = token.head
            pairs.append(
                Pair(
                    noun=token.lemma_,
                    particle=particle.text,
                    verb=verb.lemma_,
                    start=offsets.convert(token.idx),
                    end=offsets.convert(verb.idx + len(verb.text)),
                )
            )
        return pairs

    def _case_particle(self, token: Token) -> Token | None:
        """Return the token's case particle if the token heads a pair.

        :param token: A token from the parsed text.
        :return: The case particle child, or ``None`` if the token is not an argument
            of a verb or adjective, or has no case particle.
        """
        if token.dep_ not in self.ARGUMENT_LABELS or token.head.pos_ not in self.PREDICATE_POS:
            return None
        return next(
            (c for c in token.children if c.dep_ == "case" and c.text in self.CASE_PARTICLES),
            None,
        )
