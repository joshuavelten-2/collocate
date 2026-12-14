import pytest

from extraction import Pair
from pipeline.corpus_counter import CorpusCounter
from pipeline.schemas import Register, Role, SourceSentence


def _sentence(n: int, register: Register = Register.CONVERSATIONAL) -> SourceSentence:
    return SourceSentence(f"test:{n}", f"sentence {n}", register)


def _pair(noun: str, particle: str, verb: str) -> Pair:
    return Pair(noun=noun, particle=particle, verb=verb, start=0, end=3)


def _pairs_by_text(counter: CorpusCounter) -> dict:
    tables = counter.tables()
    text = {lemma.id: lemma.text for lemma in tables.lemmas}
    return {(text[p.noun_id], p.particle, text[p.verb_id]): p for p in tables.pairs}


def test_counts_each_pair_by_register():
    counter = CorpusCounter()
    counter.add(_sentence(1), [_pair("泳ぎ", "を", "覚える")])
    counter.add(_sentence(2), [_pair("泳ぎ", "を", "覚える"), _pair("泳ぎ", "を", "習う")])
    counter.add(_sentence(3, Register.WRITTEN), [_pair("泳ぎ", "を", "覚える")])

    pair = _pairs_by_text(counter)["泳ぎ", "を", "覚える"]
    assert (pair.freq, pair.freq_conv, pair.freq_written) == (3, 2, 1)


def test_lemma_frequencies_count_pairs_per_role():
    counter = CorpusCounter()
    counter.add(_sentence(1), [_pair("泳ぎ", "を", "覚える"), _pair("道", "を", "覚える")])
    counter.add(_sentence(2), [_pair("泳ぎ", "を", "習う")])

    lemmas = {(lemma.text, lemma.role): lemma.freq for lemma in counter.tables().lemmas}
    assert lemmas == {
        ("泳ぎ", Role.NOUN): 2,
        ("道", Role.NOUN): 1,
        ("覚える", Role.VERB): 2,
        ("習う", Role.VERB): 1,
    }


def test_pairs_point_at_their_lemma_ids():
    counter = CorpusCounter()
    counter.add(_sentence(1), [_pair("泳ぎ", "を", "覚える")])
    tables = counter.tables()
    lemmas = {lemma.id: (lemma.text, lemma.role) for lemma in tables.lemmas}
    [pair] = tables.pairs
    assert lemmas[pair.noun_id] == ("泳ぎ", Role.NOUN)
    assert lemmas[pair.verb_id] == ("覚える", Role.VERB)


def test_log_dice_is_14_when_noun_particle_and_verb_only_occur_together():
    assert CorpusCounter.log_dice(5, 5, 5) == 14


def test_log_dice_is_lower_for_a_verb_shared_with_other_nouns():
    counter = CorpusCounter()
    counter.add(_sentence(1), [_pair("泳ぎ", "を", "覚える")])
    counter.add(_sentence(2), [_pair("泳ぎ", "を", "学ぶ")])
    for n in range(3, 10):
        counter.add(_sentence(n), [_pair("英語", "を", "学ぶ")])

    pairs = _pairs_by_text(counter)
    # f(泳ぎ,を)=2; 覚える: f=1 → 14 + log2(2/3). 学ぶ: f=8 → 14 + log2(2/10).
    assert pairs["泳ぎ", "を", "覚える"].logdice == pytest.approx(13.415, abs=1e-3)
    assert pairs["泳ぎ", "を", "学ぶ"].logdice == pytest.approx(11.678, abs=1e-3)


def test_keeps_at_most_the_configured_number_of_examples_per_pair():
    counter = CorpusCounter(examples_per_pair=2)
    for n in range(10):
        counter.add(_sentence(n), [_pair("泳ぎ", "を", "覚える")])
    assert len(counter.tables().examples) == 2


def test_examples_keep_the_sentence_source_and_pair_offsets():
    counter = CorpusCounter()
    sentence = SourceSentence("tatoeba:4704", "泳ぎを覚えた。", Register.CONVERSATIONAL)
    counter.add(sentence, [Pair("泳ぎ", "を", "覚える", start=0, end=5)])

    [example] = counter.tables().examples
    assert (example.sentence, example.source, example.register) == (
        "泳ぎを覚えた。",
        "tatoeba:4704",
        Register.CONVERSATIONAL,
    )
    assert (example.start_offset, example.end_offset) == (0, 5)


def test_the_same_input_gives_the_same_tables():
    def build() -> CorpusCounter:
        counter = CorpusCounter(examples_per_pair=2, seed=7)
        for n in range(20):
            counter.add(_sentence(n), [_pair("泳ぎ", "を", "覚える"), _pair("道", "を", "聞く")])
        return counter

    assert build().tables() == build().tables()
