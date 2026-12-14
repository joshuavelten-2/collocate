"""Command line entry point: ``python -m pipeline --tatoeba jpn_sentences.tsv.bz2``."""

import argparse
import logging
import os
from pathlib import Path

from extraction import PairExtractor
from pipeline.corpus_counter import CorpusCounter
from pipeline.corpus_loader import CorpusLoader
from pipeline.corpus_pipeline import CorpusPipeline
from pipeline.tatoeba_reader import TatoebaReader

DEFAULT_DATABASE_URL = "postgresql://collocate:collocate@localhost:5432/collocate"


class PipelineCommand:
    """Parses command line arguments and runs a corpus build."""

    def run(self, argv: list[str] | None = None) -> int:
        """Run a corpus build as the command line asks.

        :param argv: Arguments, without the program name; ``None`` reads ``sys.argv``.
        :return: The new build's ``corpus_build`` id.
        """
        args = self._parser().parse_args(argv)
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
        pipeline = CorpusPipeline(
            extractor=PairExtractor.load(),
            counter=CorpusCounter(examples_per_pair=args.examples_per_pair),
            loader=CorpusLoader(args.database_url),
            n_process=args.n_process,
        )
        return pipeline.run(
            TatoebaReader(args.tatoeba).sentences(),
            sources=f"tatoeba:{args.tatoeba.name}"
            + (f" (first {args.limit} sentences)" if args.limit else ""),
            limit=args.limit,
        )

    @staticmethod
    def _parser() -> argparse.ArgumentParser:
        """Describe the command line.

        :return: The argument parser.
        """
        parser = argparse.ArgumentParser(
            prog="python -m pipeline", description="Build corpus data and load it into Postgres."
        )
        parser.add_argument(
            "--tatoeba", type=Path, required=True, help="Tatoeba export, jpn_sentences.tsv(.bz2)"
        )
        parser.add_argument(
            "--database-url",
            default=os.environ.get("DATABASE_URL", DEFAULT_DATABASE_URL),
            help="libpq connection string (default: $DATABASE_URL, else the local stack)",
        )
        parser.add_argument(
            "--n-process", type=int, default=2, help="GiNZA parser processes (default: 2)"
        )
        parser.add_argument(
            "--examples-per-pair", type=int, default=5, help="examples kept per pair (default: 5)"
        )
        parser.add_argument("--limit", type=int, help="use only the first N sentences")
        return parser


if __name__ == "__main__":
    PipelineCommand().run()
