import bz2

import pytest

from pipeline.schemas import Register, SourceSentence
from pipeline.tatoeba_reader import TatoebaReader

EXPORT = (
    "4704\tjpn\t泳ぎを覚えた。\n"
    "4705\teng\tI learned to swim.\n"
    "4706\tjpn\t  \n"
    "4707\tjpn\t宝くじに当たった。\n"
)


def test_reads_japanese_sentences_with_their_tatoeba_ids(tmp_path):
    path = tmp_path / "jpn_sentences.tsv"
    path.write_text(EXPORT, encoding="utf-8")
    assert list(TatoebaReader(path).sentences()) == [
        SourceSentence("tatoeba:4704", "泳ぎを覚えた。", Register.CONVERSATIONAL),
        SourceSentence("tatoeba:4707", "宝くじに当たった。", Register.CONVERSATIONAL),
    ]


def test_reads_a_bz2_compressed_export(tmp_path):
    path = tmp_path / "jpn_sentences.tsv.bz2"
    path.write_bytes(bz2.compress(EXPORT.encode("utf-8")))
    assert [s.source for s in TatoebaReader(path).sentences()] == ["tatoeba:4704", "tatoeba:4707"]


def test_a_malformed_line_raises_with_its_line_number(tmp_path):
    path = tmp_path / "jpn_sentences.tsv"
    path.write_text("4704\tjpn\t泳ぎを覚えた。\nbroken line\n", encoding="utf-8")
    with pytest.raises(ValueError, match=":2:"):
        list(TatoebaReader(path).sentences())
