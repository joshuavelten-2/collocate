from parser.schemas import MAX_TEXT_LENGTH


def _parse(client, text: str) -> list[dict]:
    response = client.post("/parse", json={"text": text})
    assert response.status_code == 200
    return response.json()["pairs"]


def test_returns_each_pair_with_its_span(client):
    assert _parse(client, "泳ぎを学ぶのは難しい") == [
        {"noun": "泳ぎ", "particle": "を", "verb": "学ぶ", "start": 0, "end": 5},
    ]


def test_offsets_count_utf16_code_units_after_a_non_bmp_character(client):
    # 𠮷 is one code point but two UTF-16 code units (ADR-0003). The test set's case.
    text = "𠮷野さんが泳ぎを学ぶ"
    pair = next(p for p in _parse(client, text) if p["noun"] == "泳ぎ")
    assert (pair["start"], pair["end"]) == (6, 11)
    # Slicing the text as JavaScript or Java would gives back the pair.
    utf16 = text.encode("utf-16-le")
    assert utf16[pair["start"] * 2 : pair["end"] * 2].decode("utf-16-le") == "泳ぎを学ぶ"


def test_offsets_point_into_the_full_text_across_sentences(client):
    text = "友達と会った。家に帰る。"
    pair = next(p for p in _parse(client, text) if p["noun"] == "家")
    assert text[pair["start"] : pair["end"]] == "家に帰る"


def test_pairs_a_noun_with_a_distant_verb(client):
    pairs = _parse(client, "泳ぎを子どもの頃に覚えた")
    triples = [(p["noun"], p["particle"], p["verb"]) for p in pairs]
    assert ("泳ぎ", "を", "覚える") in triples


def test_text_without_pairs_returns_an_empty_list(client):
    assert _parse(client, "泳ぎは難しい") == []


def test_empty_text_returns_an_empty_list(client):
    assert _parse(client, "") == []


def test_text_at_the_size_cap_is_accepted(client):
    assert client.post("/parse", json={"text": "あ" * MAX_TEXT_LENGTH}).status_code == 200


def test_text_over_the_size_cap_is_rejected(client):
    response = client.post("/parse", json={"text": "あ" * (MAX_TEXT_LENGTH + 1)})
    assert response.status_code == 422


def test_a_body_without_text_is_rejected(client):
    assert client.post("/parse", json={}).status_code == 422


def test_health_reports_ok_once_started(client):
    response = client.get("/health")
    assert (response.status_code, response.json()) == (200, {"status": "ok"})
