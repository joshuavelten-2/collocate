"""Reading Japanese sentences from a Tatoeba export."""

import bz2
from collections.abc import Iterator
from pathlib import Path

from pipeline.schemas import Register, SourceSentence


class TatoebaReader:
    """Reads Tatoeba's per-language sentence export.

    The export (``jpn_sentences.tsv.bz2`` from https://downloads.tatoeba.org/exports/
    per_language/jpn/) has one sentence per line: ``id<TAB>lang<TAB>text``, with no
    quoting. The file may be bz2-compressed or plain.

    :param path: Path to the export.
    """

    LANGUAGE = "jpn"

    def __init__(self, path: Path) -> None:
        self._path = path

    def sentences(self) -> Iterator[SourceSentence]:
        """Yield every Japanese sentence in the export, in file order.

        Blank sentences and lines in other languages are skipped.

        :return: The sentences, each with a ``tatoeba:<id>`` source.
        :raises ValueError: If a line does not have three tab-separated fields.
        """
        opener = bz2.open if self._path.suffix == ".bz2" else open
        with opener(self._path, "rt", encoding="utf-8") as lines:
            for number, line in enumerate(lines, start=1):
                fields = line.rstrip("\r\n").split("\t")
                if len(fields) != 3:
                    raise ValueError(f"{self._path}:{number}: expected 3 fields, got {fields!r}")
                sentence_id, language, text = fields
                text = text.strip()
                if language == self.LANGUAGE and text:
                    yield SourceSentence(
                        source=f"tatoeba:{sentence_id}",
                        text=text,
                        register=Register.CONVERSATIONAL,
                    )
