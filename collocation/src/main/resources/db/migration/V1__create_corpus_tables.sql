-- Corpus data written by the offline pipeline (nlp/pipeline) and read only by this service.
-- The pipeline loads each corpus build into *_next copies of lemma, pair and example, then
-- swaps them in by renaming, so readers never see a half-loaded build (ADR-0001).

CREATE TABLE corpus_build (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    built_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    sources  TEXT        NOT NULL,
    is_live  BOOLEAN     NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX corpus_build_one_live ON corpus_build (is_live) WHERE is_live;

-- A dictionary form in one role: 'noun', or 'verb' (the predicate, verb or adjective).
-- freq is the number of pairs the lemma appears in, in that role.
CREATE TABLE lemma (
    id   BIGINT  PRIMARY KEY,
    text TEXT    NOT NULL,
    role TEXT    NOT NULL CHECK (role IN ('noun', 'verb')),
    freq INTEGER NOT NULL
);
CREATE UNIQUE INDEX lemma_text_role ON lemma (text, role);

CREATE TABLE pair (
    id           BIGINT           PRIMARY KEY,
    noun_id      BIGINT           NOT NULL,
    particle     TEXT             NOT NULL,
    verb_id      BIGINT           NOT NULL,
    freq         INTEGER          NOT NULL,
    freq_written INTEGER          NOT NULL,
    freq_conv    INTEGER          NOT NULL,
    logdice      DOUBLE PRECISION NOT NULL
);
CREATE INDEX pair_np ON pair (noun_id, particle);
CREATE UNIQUE INDEX pair_npv ON pair (noun_id, particle, verb_id);

-- start_offset/end_offset: the pair's span in the sentence, in UTF-16 code units (ADR-0003).
-- source identifies the sentence for attribution, e.g. 'tatoeba:12345'.
CREATE TABLE example (
    id           BIGINT  PRIMARY KEY,
    pair_id      BIGINT  NOT NULL,
    sentence     TEXT    NOT NULL,
    source       TEXT    NOT NULL,
    register     TEXT    NOT NULL CHECK (register IN ('written', 'conv')),
    start_offset INTEGER NOT NULL,
    end_offset   INTEGER NOT NULL
);
CREATE INDEX example_pair ON example (pair_id);
