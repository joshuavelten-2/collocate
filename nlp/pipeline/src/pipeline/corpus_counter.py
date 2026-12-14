"""Counting pairs over a corpus and turning the counts into table rows."""

import math
import random
from collections import Counter, defaultdict

from extraction import Pair
from pipeline.schemas import (
    CorpusTables,
    ExampleRow,
    LemmaRow,
    PairRow,
    Register,
    Role,
    SourceSentence,
)

type _PairKey = tuple[str, str, str]


class CorpusCounter:
    """Accumulates pair counts and example sentences, one sentence at a time.

    Examples are a uniform random sample of each pair's sentences (reservoir sampling),
    so memory stays bounded however large the corpus is. The sample is seeded, so a
    rebuild from the same corpus gives the same examples.

    :param examples_per_pair: Most example sentences kept for each pair.
    :param seed: Seed for the example sample.
    """

    def __init__(self, examples_per_pair: int = 5, seed: int = 0) -> None:
        self._examples_per_pair = examples_per_pair
        self._random = random.Random(seed)
        self._freq: dict[_PairKey, Counter[Register]] = defaultdict(Counter)
        self._examples: dict[_PairKey, list[tuple[SourceSentence, Pair]]] = defaultdict(list)

    def add(self, sentence: SourceSentence, pairs: list[Pair]) -> None:
        """Count the pairs found in one sentence.

        :param sentence: The sentence the pairs were found in.
        :param pairs: The pairs, with offsets into ``sentence.text``.
        """
        for pair in pairs:
            key = (pair.noun, pair.particle, pair.verb)
            counts = self._freq[key]
            counts[sentence.register] += 1
            self._sample_example(key, counts.total(), (sentence, pair))

    def tables(self) -> CorpusTables:
        """Build the rows to load, with ids and logDice scores.

        :return: Lemma, pair and example rows. Ids start at 1 and follow sorted order,
            so the same counts always give the same rows.
        """
        noun_freq: Counter[str] = Counter()
        verb_freq: Counter[str] = Counter()
        noun_particle_freq: Counter[tuple[str, str]] = Counter()
        for (noun, particle, verb), counts in self._freq.items():
            noun_freq[noun] += counts.total()
            verb_freq[verb] += counts.total()
            noun_particle_freq[noun, particle] += counts.total()

        lemmas = [
            LemmaRow(id=i, text=text, role=role, freq=freq)
            for i, (text, role, freq) in enumerate(
                [(t, Role.NOUN, f) for t, f in sorted(noun_freq.items())]
                + [(t, Role.VERB, f) for t, f in sorted(verb_freq.items())],
                start=1,
            )
        ]
        lemma_id = {(row.text, row.role): row.id for row in lemmas}

        pairs: list[PairRow] = []
        examples: list[ExampleRow] = []
        for pair_id, key in enumerate(sorted(self._freq), start=1):
            noun, particle, verb = key
            counts = self._freq[key]
            pairs.append(
                PairRow(
                    id=pair_id,
                    noun_id=lemma_id[noun, Role.NOUN],
                    particle=particle,
                    verb_id=lemma_id[verb, Role.VERB],
                    freq=counts.total(),
                    freq_written=counts[Register.WRITTEN],
                    freq_conv=counts[Register.CONVERSATIONAL],
                    logdice=self.log_dice(
                        counts.total(), noun_particle_freq[noun, particle], verb_freq[verb]
                    ),
                )
            )
            for sentence, pair in self._examples[key]:
                examples.append(
                    ExampleRow(
                        id=len(examples) + 1,
                        pair_id=pair_id,
                        sentence=sentence.text,
                        source=sentence.source,
                        register=sentence.register,
                        start_offset=pair.start,
                        end_offset=pair.end,
                    )
                )
        return CorpusTables(lemmas=lemmas, pairs=pairs, examples=examples)

    @staticmethod
    def log_dice(pair_freq: int, noun_particle_freq: int, verb_freq: int) -> float:
        """Score how strongly a noun + particle attracts a verb.

        ``logDice = 14 + log2(2·f(noun, particle, verb) / (f(noun, particle) + f(verb)))``.
        The maximum is 14, when the noun + particle and the verb only occur together.

        :param pair_freq: Occurrences of the pair.
        :param noun_particle_freq: Occurrences of the noun + particle with any verb.
        :param verb_freq: Occurrences of the verb in any pair.
        :return: The logDice score.
        """
        return 14 + math.log2(2 * pair_freq / (noun_particle_freq + verb_freq))

    def _sample_example(
        self, key: _PairKey, seen: int, candidate: tuple[SourceSentence, Pair]
    ) -> None:
        """Offer one occurrence of a pair to that pair's example sample.

        :param key: The pair.
        :param seen: How many times the pair has been seen, this occurrence included.
        :param candidate: The sentence and the pair as found in it.
        """
        sample = self._examples[key]
        if len(sample) < self._examples_per_pair:
            sample.append(candidate)
            return
        slot = self._random.randrange(seen)
        if slot < self._examples_per_pair:
            sample[slot] = candidate
