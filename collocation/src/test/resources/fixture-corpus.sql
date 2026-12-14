-- A tiny corpus build for tests, shaped like the real Tatoeba build: thin counts, and
-- freq-1 pairs whose logDice is high only because they are rare (泳ぎをこわい is a
-- parse error in the real data).
TRUNCATE lemma, pair, example, corpus_build;

INSERT INTO corpus_build (sources, is_live) VALUES ('fixture', true);

INSERT INTO lemma (id, text, role, freq) VALUES
    (1, '泳ぎ',   'noun', 33),
    (2, '妻',     'noun', 189),
    (3, '抽選',   'noun', 1),
    (4, '日本語', 'noun', 50),
    (11, '覚える', 'verb', 40),
    (12, '習う',   'verb', 30),
    (13, 'こわい', 'verb', 5),
    (14, '教える', 'verb', 60),
    (15, '行く',   'verb', 500),
    (16, '会う',   'verb', 200),
    (17, '学ぶ',   'verb', 25),
    (18, 'プレゼント', 'verb', 3);

INSERT INTO pair (id, noun_id, particle, verb_id, freq, freq_written, freq_conv, logdice) VALUES
    (1, 1, 'を', 11, 2, 0, 2, 7.39),   -- 泳ぎを覚える
    (2, 1, 'を', 12, 1, 0, 1, 6.99),   -- 泳ぎを習う: freq 1, never suggested
    (3, 1, 'を', 13, 1, 0, 1, 10.54),  -- 泳ぎをこわい: freq 1, never suggested
    (4, 1, 'を', 14, 3, 0, 3, 6.45),   -- 泳ぎを教える
    (5, 1, 'に', 15, 6, 0, 6, 4.81),   -- 泳ぎに行く: shares neither particle nor verb with 泳ぎを学ぶ
    (6, 2, 'に', 16, 3, 0, 3, 5.00),   -- 妻に会う
    (7, 2, 'と', 16, 2, 0, 2, 4.01),   -- 妻と会う
    (8, 3, 'で', 18, 1, 0, 1, 9.45),   -- 抽選でプレゼント
    (9, 4, 'を', 17, 4, 0, 4, 8.00);   -- 日本語を学ぶ

INSERT INTO example (id, pair_id, sentence, source, register, start_offset, end_offset) VALUES
    (1, 1, '泳ぎを覚えた。', 'tatoeba:1', 'conv', 0, 5),
    (2, 1, '子どもの頃に泳ぎを覚えた。', 'tatoeba:2', 'conv', 6, 11),
    (3, 1, '彼は川で泳ぎを覚えた。', 'wikipedia:3', 'written', 4, 9);
