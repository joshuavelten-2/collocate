"""The corpus build: read sentences, extract and count pairs, load them into Postgres."""

import logging
from collections.abc import Iterable
from itertools import islice, tee

from extraction import PairExtractor
from pipeline.corpus_counter import CorpusCounter
from pipeline.corpus_loader import CorpusLoader
from pipeline.schemas import SourceSentence

log = logging.getLogger(__name__)


class CorpusPipeline:
    """Runs one corpus build from start to finish.

    :param extractor: Finds pairs in sentences; the same rules the parser service uses.
    :param counter: Accumulates counts and examples.
    :param loader: Loads the finished build into Postgres.
    :param n_process: Number of processes GiNZA parses with. Each holds its own model,
        so memory grows with it.
    :param progress_every: Log progress after this many sentences.
    """

    def __init__(
        self,
        extractor: PairExtractor,
        counter: CorpusCounter,
        loader: CorpusLoader,
        n_process: int = 1,
        progress_every: int = 10_000,
    ) -> None:
        self._extractor = extractor
        self._counter = counter
        self._loader = loader
        self._n_process = n_process
        self._progress_every = progress_every

    def run(
        self, sentences: Iterable[SourceSentence], sources: str, limit: int | None = None
    ) -> int:
        """Build the corpus from sentences and make it live.

        :param sentences: Sentences from the source corpora.
        :param sources: Description of the source corpora, recorded with the build.
        :param limit: Use at most this many sentences, for a quick trial build.
        :return: The new build's ``corpus_build`` id.
        """
        sentences, texts = tee(islice(sentences, limit))
        found = self._extractor.extract_many((s.text for s in texts), n_process=self._n_process)
        for count, (sentence, pairs) in enumerate(zip(sentences, found, strict=True), start=1):
            self._counter.add(sentence, pairs)
            if count % self._progress_every == 0:
                log.info("parsed %d sentences", count)
        tables = self._counter.tables()
        log.info(
            "loading %d lemmas, %d pairs, %d examples",
            len(tables.lemmas),
            len(tables.pairs),
            len(tables.examples),
        )
        build_id = self._loader.load(tables, sources)
        log.info("corpus build %d is live", build_id)
        return build_id
