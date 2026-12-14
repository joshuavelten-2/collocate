import psycopg
import pytest

from extraction import Pair
from pipeline.corpus_counter import CorpusCounter
from pipeline.corpus_loader import CorpusLoader
from pipeline.schemas import CorpusTables, Register, SourceSentence

COUNT_QUERY = """
    SELECT p.freq FROM pair p
    JOIN lemma n ON n.id = p.noun_id AND n.role = 'noun'
    JOIN lemma v ON v.id = p.verb_id AND v.role = 'verb'
    WHERE n.text = %s AND p.particle = %s AND v.text = %s
"""


def _tables(*triples: tuple[str, str, str]) -> CorpusTables:
    counter = CorpusCounter()
    for n, (noun, particle, verb) in enumerate(triples):
        text = f"{noun}{particle}{verb}"
        sentence = SourceSentence(f"tatoeba:{n}", text, Register.CONVERSATIONAL)
        counter.add(sentence, [Pair(noun, particle, verb, start=0, end=3)])
    return counter.tables()


def test_loads_pairs_so_a_pair_has_a_count(database):
    CorpusLoader(database).load(
        _tables(("泳ぎ", "を", "覚える"), ("泳ぎ", "を", "覚える"), ("泳ぎ", "を", "習う")),
        sources="test",
    )
    with psycopg.connect(database) as conn:
        assert conn.execute(COUNT_QUERY, ("泳ぎ", "を", "覚える")).fetchone() == (2,)
        assert conn.execute("SELECT count(*) FROM example").fetchone() == (3,)


def test_a_new_build_replaces_the_old_one_and_becomes_live(database):
    loader = CorpusLoader(database)
    first = loader.load(_tables(("泳ぎ", "を", "学ぶ")), sources="first")
    second = loader.load(_tables(("泳ぎ", "を", "覚える")), sources="second")

    with psycopg.connect(database) as conn:
        assert conn.execute(COUNT_QUERY, ("泳ぎ", "を", "学ぶ")).fetchone() is None
        assert conn.execute(COUNT_QUERY, ("泳ぎ", "を", "覚える")).fetchone() == (1,)
        builds = conn.execute("SELECT id, is_live FROM corpus_build ORDER BY id").fetchall()
        assert builds == [(first, False), (second, True)]


def test_the_live_tables_keep_their_migration_index_names_across_builds(database):
    def index_names() -> set[str]:
        with psycopg.connect(database) as conn:
            rows = conn.execute(
                "SELECT indexname FROM pg_indexes WHERE schemaname = current_schema()"
            ).fetchall()
        return {name for (name,) in rows}

    before = index_names()
    loader = CorpusLoader(database)
    loader.load(_tables(("泳ぎ", "を", "覚える")), sources="first")
    loader.load(_tables(("泳ぎ", "を", "覚える")), sources="second")
    assert index_names() == before


def test_a_failed_load_leaves_the_live_build_untouched(database):
    loader = CorpusLoader(database)
    loader.load(_tables(("泳ぎ", "を", "覚える")), sources="good")
    bad = _tables(("泳ぎ", "を", "学ぶ"))
    bad.lemmas.append(bad.lemmas[0])  # duplicate primary key

    with pytest.raises(psycopg.errors.UniqueViolation):
        loader.load(bad, sources="bad")
    with psycopg.connect(database) as conn:
        assert conn.execute(COUNT_QUERY, ("泳ぎ", "を", "覚える")).fetchone() == (1,)
        assert conn.execute("SELECT sources FROM corpus_build WHERE is_live").fetchone() == (
            "good",
        )
