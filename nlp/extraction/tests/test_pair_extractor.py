from extraction import Pair, PairExtractor


def _triples(extractor: PairExtractor, text: str) -> list[tuple[str, str, str]]:
    return [(p.noun, p.particle, p.verb) for p in extractor.extract(text)]


def test_extracts_noun_particle_verb_pair_with_its_span(extractor):
    assert extractor.extract("泳ぎを学ぶのは難しい") == [
        Pair(noun="泳ぎ", particle="を", verb="学ぶ", start=0, end=5),
    ]


def test_pairs_a_noun_with_its_verb_across_intervening_words_by_dictionary_form(extractor):
    assert ("泳ぎ", "を", "覚える") in _triples(extractor, "泳ぎを子どもの頃に覚えた")


def test_extracts_pairs_with_particles_other_than_wo(extractor):
    assert ("宝くじ", "に", "当たる") in _triples(extractor, "宝くじに当たった")
    assert ("契約", "が", "終わる") in _triples(extractor, "契約が終わる")


def test_offsets_count_utf16_code_units_after_a_non_bmp_character(extractor):
    # 𠮷 is outside the BMP: one code point but two UTF-16 code units (ADR-0003).
    pair = next(p for p in extractor.extract("𠮷野さんが泳ぎを学ぶ") if p.noun == "泳ぎ")
    assert (pair.start, pair.end) == (6, 11)


def test_ignores_a_topic_marked_with_wa(extractor):
    assert extractor.extract("泳ぎは難しい") == []


def test_extracts_pairs_whose_predicate_is_an_adjective(extractor):
    assert ("空", "が", "青い") in _triples(extractor, "空が青い")


def test_ignores_a_noun_that_modifies_another_noun(extractor):
    assert _triples(extractor, "子どもの本を読んだ") == [("本", "を", "読む")]


def test_span_ends_at_the_verb_stem_without_its_inflection(extractor):
    # GiNZA splits 覚えた into 覚え + た; the span covers 泳ぎを覚え.
    pair = extractor.extract("泳ぎを覚えた")[0]
    assert (pair.start, pair.end) == (0, 5)


def test_offsets_point_into_the_full_text_across_sentences(extractor):
    text = "友達と会った。家に帰る。"
    pair = next(p for p in extractor.extract(text) if p.noun == "家")
    assert text[pair.start : pair.end] == "家に帰る"


def test_extract_many_matches_extract_for_each_text(extractor):
    texts = ["泳ぎを覚えた", "泳ぎは難しい", "𠮷野さんが泳ぎを学ぶ"]
    assert list(extractor.extract_many(texts)) == [extractor.extract(t) for t in texts]
