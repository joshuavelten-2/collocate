# Collocation Checker: project plan

> Paste a Japanese sentence. See which word pairings native writers actually use.

## 1. Problem

Advanced Japanese learners (N2–N1) understand far more than they can produce. Their output
is grammatical but unnatural, because they pick verbs by translating from English:

| Learner wrote | Native choice | Why it's off |
|---|---|---|
| 泳ぎを学ぶ | 泳ぎを覚える／習う | 学ぶ is not paired with 泳ぎ |
| 時間を切る | 時間切れになる／時間が足りなくなる | not a phrase |
| 妻を会った | 妻に会った | 会う takes に |
| 抽選を勝つ | 宝くじに当たる | wrong noun and wrong verb |

LLM tutors can catch these, but they are sometimes confidently wrong, and a learner can't
tell when. Existing corpus tools (e.g. NINJAL-LWP) have excellent data but are built for
linguists: you look up one word at a time and the interface is entirely in Japanese.

**Gap:** nobody offers "paste your sentence, see what's unnatural, see what natives use"
for learners, backed by real usage counts rather than model opinion.

## 2. Product

**End goal: a Grammarly-like Chrome extension.** The learner writes in any text box on any
site; unnatural pairs get underlined as they type; clicking an underline opens a card with
what natives write instead, and one click applies it. Every milestone serves this. The web
app is the demo and test harness for the same editor pieces, not a separate product.

### Core features (v1)
0. **Live underlines, in place**: checked as you type (debounced, only changed sentences
   re-sent), drawn over the text box itself, in the extension and in the web app's editor.
   A card on the underline shows suggestions and examples; **Apply** rewrites the text
   (particle swaps first; verb swaps once the parser can conjugate).
1. **Check**: each sentence written. Each noun + particle + verb pair is scored against a corpus.
   Rare or unseen pairs are highlighted.
2. **Suggest**: for a flagged pair, show common collocations that keep the noun and change
   the particle, the verb, or both (泳ぎを学ぶ → 泳ぎを覚える／習う; 妻を会う → 妻に会う),
   with frequency bars.
3. **Examples**: real corpus sentences for any pair, with the pair highlighted and the
   source shown.
4. **Register**: label each count as *written* (Wikipedia) or *conversational* (Tatoeba).

### Stretch
- **Explain** (AI): an LLM explains the difference between two pairs using *only* the
  retrieved example sentences, not its own knowledge. Pitch: "An LLM explains, the corpus
  decides."
- **Did you mean**: use embeddings to suggest verbs with similar meaning that are more
  common with that noun.

### Not in scope
- Grammar checking (tense, conjugation, keigo).
- Choosing between two verbs that are both natural but mean different things (e.g.
  契約が終わる "the contract expires" vs 契約がまとまる "the deal is done"). Frequency
  can't tell intent. Show both pairs and their examples, and don't flag either. (For a
  *flagged* pair, the suggestions are ordered by what the sentence means: S3.)
- Rich editors that draw their own text (Google Docs' canvas). Plain text boxes and
  ordinary `contenteditable` first.

## 3. Architecture

```
        ┌──────────────────────── offline batch job ────────────────────────┐
        │  corpus (Wikipedia + Tatoeba)                                     │
        │     → Python pipeline (GiNZA dependency parse)                    │
        │     → extract (noun, particle, verb) by dictionary form           │
        │     → count, score (logDice), sample example sentences            │
        │     → load into Postgres ──────────────────────────┐              │
        └────────────────────────────────────────────────────┼──────────────┘
                                                             ▼
 Web app (React) ──────┐                                ┌──────────┐
                       ├──► Gateway ──► Collocation ────┤ Postgres │
 Chrome ext (React) ───┘   (Spring      service         └──────────┘
                            Cloud       (Spring Boot)
                            Gateway)        │ REST
                                            ▼
                                     Parser service
                                     (FastAPI + GiNZA)
```

Split services only where there's a real reason: a different runtime, a different scaling
profile, or a cost/secret to isolate.

| Service | Tech | Owns | Why it's separate |
|---|---|---|---|
| **Corpus pipeline** | Python + GiNZA | Building corpus data | A batch job, not a service. Runs offline for hours; nothing calls it. |
| **Parser service** | Python, FastAPI + GiNZA | Parsing input text into pairs | GiNZA is Python-only, and dependency parsing is needed for long-distance pairs. Stateless and CPU-heavy, so it scales on its own. |
| **Collocation service** | Spring Boot | `/check`, `/suggest`, `/examples`; the only reader of corpus data | The core domain logic: lookups, scoring, flagging, ranking. |
| **Gateway** | Spring Cloud Gateway | The public entry point | CORS, per-IP rate limiting, request size cap, routing. Needed because the extension can't hold secrets. |
| ~~Explain service~~ | | | Built as the `explain` package of the collocation service instead ([ADR-0009](docs/adr/0009-explain-in-the-collocation-service.md)). |
| **User service** (future) | Spring Boot + Postgres | Accounts, history, saved pairs | Not built until a feature needs it. |

Deliberately *not* split: check/suggest/examples (same data, change together), and
scoring (it's math on query results).

- **Frontends**: React (Vite, no Next.js: nothing to server-render) for the web app;
  React for the Chrome extension too, so the suggestion card and underlines are one set
  of components ([ADR-0008](docs/adr/0008-react-for-the-extension.md)). Shared TypeScript packages: an API client generated from the collocation
  service's OpenAPI spec, and framework-agnostic offset→highlight logic.
- **Service-to-service**: REST/JSON with OpenAPI contracts
  ([ADR-0002](docs/adr/0002-rest-between-services.md)).
- **Data**: Postgres ([ADR-0001](docs/adr/0001-postgres-for-corpus-data.md)), read with
  `JdbcClient` and plain SQL ([ADR-0007](docs/adr/0007-jdbcclient-not-jpa.md)).

### Tooling
- **Python**: a uv workspace under `nlp/` with one lockfile: `extraction/` (shared
  text → pairs rules), `pipeline/` and `parser/` both depend on it. ruff + pytest.
- **Java**: Java 21, Spring Boot, Maven via the `./mvnw` wrapper. One Maven project per
  service (`collocation/`, `gateway/`).
- **Frontend**: a pnpm workspace under `ui/`: `web/` (React + Vite, CSS modules),
  `shared/` (the theme CSS, the API client, offset → highlight segments, verdicts,
  following edits, source attribution), `components/` (the text box with underlines,
  suggestion card, badge and the rest, in Storybook: `make storybook`), later `extension/` (React too, so the components are shared:
  [ADR-0008](docs/adr/0008-react-for-the-extension.md)). Colours, themes and fonts are
  decided in [`design/`](design/README.md); `make theme` generates the CSS from it. The client's types are generated from
  `ui/shared/openapi.json`, which `make api-spec` saves from the running collocation service;
  CI fails if either drifts. TypeScript stays on 6.x: 7.x has no compiler API yet, which
  openapi-typescript and typescript-eslint need. `pnpm dev` proxies `/v1` to
  `localhost:8080` (override with `COLLOCATION_URL`), so no CORS is needed until the gateway.
- **Running it**: docker-compose for Postgres and the services; a root Makefile for common
  commands (`make up`, `make test`, `make pipeline`).
- **Fallback, if you want to drop the parser service**: Java with Sudachi splits the words,
  and a rule pairs each noun + case particle with the next verb in the clause. It's
  simpler, but it misses long-distance pairs (泳ぎを子どもの頃に覚えた).

## 4. Data

### Sources (verify licenses before shipping)
| Corpus | Register | Size | License (to confirm) |
|---|---|---|---|
| Japanese Wikipedia dump | written, encyclopedic | sample 2–5M sentences | CC BY-SA |
| Tatoeba (Japanese sentences) | conversational | ~200k sentences | CC BY |

Example sentences shown in the UI need attribution per their license.

### Extracting pairs with GiNZA
- For each token whose dependency label is `obj`, `obl`, `iobj` or `nsubj`, and whose head
  is a VERB or ADJ: take the noun's dictionary form, its case-particle child (label `case`:
  を, に, が, で, と, から, まで, へ), and the head's dictionary form.
- Store dictionary forms so conjugations match (覚えた → 覚える).
- Parsing is slow. Parallelize with `nlp.pipe(n_process=…)` and run overnight.

### Schema (Postgres; migrations owned by the collocation service via Flyway)
The live schema is `collocation/src/main/resources/db/migration/`; in short:
```sql
corpus_build (id BIGINT PK, built_at TIMESTAMPTZ, sources TEXT, is_live BOOLEAN)
lemma   (id BIGINT PK, text TEXT, role TEXT,  -- 'noun' or 'verb' (verb or adjective)
         freq INTEGER)                        -- pairs the lemma is in, in that role
pair    (id BIGINT PK, noun_id BIGINT, particle TEXT, verb_id BIGINT,
         freq INTEGER, freq_written INTEGER, freq_conv INTEGER, logdice DOUBLE PRECISION)
example (id BIGINT PK, pair_id BIGINT, sentence TEXT, source TEXT, register TEXT,
         start_offset INT, end_offset INT)   -- UTF-16 positions of the pair, for highlighting
CREATE UNIQUE INDEX lemma_text_role ON lemma(text, role);
CREATE INDEX pair_np  ON pair(noun_id, particle);
CREATE UNIQUE INDEX pair_npv ON pair(noun_id, particle, verb_id);
```
`end` is a reserved word in Postgres, hence `start_offset`/`end_offset`. The pipeline loads
a new build with `COPY` into `*_next` tables, then renames them over the live ones in the
same transaction; `corpus_build` records which build is live. The collocation service
applies the migrations at startup.

### Scoring
- **logDice** (also used by Sketch Engine). It's stable across corpus sizes and doesn't
  overrate rare words:
  `logDice = 14 + log2( 2·f(noun,particle,verb) / (f(noun,particle) + f(verb)) )`
- **Candidates** for a pair (noun, particle, verb) are corpus pairs with the same noun that
  share either the particle (other verbs) or the verb (other particles).
- **Flag rule** (thresholds are `collocate.scoring.*` properties; raise them as the corpus
  grows, tune them on the test set in §7):
  - A noun the corpus has seen in fewer than 2 pairs is not judged: no flag, no
    suggestions (`enoughData: false`). Too little data to say anything.
  - Suggestions are candidates seen at least twice, strongest logDice first. On a thin
    corpus, a pair seen once with a rare verb gets a high logDice by accident.
  - A pair is flagged if it isn't in the corpus (or below a minimum frequency) and it has
    at least one suggestion. With no reliable alternative it is not judged.
  - Later (milestone 7): also flag a pair whose logDice is well below its best suggestion.
- **Register is for scoring, not a label.** `freq_written`/`freq_conv` record which
  corpus a pair was counted in, not whether the pair itself is written or spoken
  Japanese. Wikipedia will outnumber Tatoeba about 20:1, so scoring on the merged count
  would let it decide almost everything. Score each register against its own corpus size
  instead:
  - Don't flag a pair that is common in *either* register, so everyday pairs that
    encyclopedias rarely use aren't flagged.
  - Don't rank a stiff, written-only suggestion above a natural one that is common in
    conversation (泳ぎを学ぶ → 覚える／習う, not 習得する).

  The user sees a flag and ranked suggestions; register stays internal (at most a
  "seen in Wikipedia / everyday sentences" note on examples). A casual/formal toggle can
  come later if users ask for it.

## 5. API

### Collocation service (public, via the gateway)
```
POST /v1/check      { "text": "泳ぎを学ぶのは難しい" }
→ { "pairs": [ { "start": 0, "end": 5, "noun": "泳ぎ", "particle": "を",
                 "verb": "学ぶ", "freq": 0, "logdice": null, "flagged": true,
                 "enoughData": true,
                 "suggestions": [
                   {"particle":"を","verb":"覚える","freq":812,"logdice":9.4},
                   {"particle":"を","verb":"習う","freq":640,"logdice":8.9} ] } ] }

GET  /v1/suggest?noun=泳ぎ&particle=を&verb=学ぶ&limit=10
GET  /v1/examples?noun=泳ぎ&particle=を&verb=覚える&register=conv&limit=5
POST /v1/rank       { "sentence": "先生は子どもたちに泳ぎを学ぶ。", "noun": "泳ぎ", "particle": "を", "verb": "学ぶ" }
→ { "suggestions": [ {"particle":"を","verb":"教える",...}, {"particle":"を","verb":"覚える",...} ], "byMeaning": true }
POST /v1/explain    { "noun": "泳ぎ", "particle": "を", "verb": "学ぶ",
                      "suggestion": { "particle": "を", "verb": "覚える" } }
→ { "text": "… as in [1] …", "examples": [ { "number": 1, "ofLearnersPair": false, "example": {...} } ] }
```
`start`/`end` are **positions in the input, counted in UTF-16 code units**
([ADR-0003](docs/adr/0003-utf16-offsets.md)), the way JavaScript and Java count. Any client
(web, extension) can highlight without parsing again. Input can be a large chunk (the
extension sends whole selections). The collocation service passes it whole to the parser,
which splits it into sentences and returns offsets into the full text; the gateway caps
request size (e.g. 5,000 characters).

### Parser service (internal)
```
POST /parse { "text": "..." } → { "pairs": [ {noun, particle, verb, start, end} ] }
```
Offsets are converted from GiNZA's code points to UTF-16 before responding. The parser
returns pairs, not tokens ([ADR-0005](docs/adr/0005-parser-returns-pairs.md)); its extraction
rules live in a Python package shared with the pipeline, so corpus and input are paired
identically.

## 6. Milestones

Built piece by piece: each milestone introduces one new thing and ends with something
runnable.

| # | Milestone | Done when |
|---|---|---|
| 0 | Repo setup | Monorepo (`nlp/` uv workspace with `extraction/`, `pipeline/`, `parser/`; `collocation/`; later `gateway/`, `ui/`), docker-compose with Postgres, CI running lint and tests |
| 1 | Pipeline on Tatoeba | Tatoeba loaded into Postgres; `泳ぎ を 覚える` has a count |
| 2 | Parser service | `/parse` returns pairs with correct UTF-16 positions; unit tests incl. a non-BMP character |
| 3 | Collocation service | `/check`, `/suggest`, `/examples` against Postgres, calling the parser; Spring tests |
| 4 | End to end | docker-compose runs all three; `curl /v1/check` works |
| 5 | Web app (React) | ✅ Paste → highlights → click for suggestions + examples. Superseded by 6: its API client, highlight logic and tokens carry over |
| 6 | Live editor core | Framework-agnostic in `ui/shared`: an overlay that underlines pairs on a `<textarea>` as you type (debounced, per-sentence cache), and a suggestion card anchored to the underline. The web app becomes one editor using it. Checked in a real browser |
| 7 | Chrome extension MVP | Underlines and cards in text boxes on any site (content script, shadow DOM), talking to the local stack |
| 8 | Trustworthy suggestions | Wikipedia sample loaded (register split); particle swaps ranked properly (妻を会う → 妻に会う); §7 test set runs as an automated test |
| 9 | Apply | One click rewrites the text: particle swaps, then verb swaps conjugated by the parser service (学んだ → 覚えた) |
| 10 | Gateway + deploy | Public API behind Spring Cloud Gateway (CORS for the extension, per-IP rate limit, size cap); extension points at it; README with demo GIF |
| 11 | Ship the extension | `contenteditable` support (Gmail-style editors), settings popup, Chrome Web Store listing |
| S1 | ✅ Explain (LLM, grounded in examples) | Explanation cites only retrieved examples and writes no Japanese outside the evidence; checked by `GroundingCheck`, retried once ([ADR-0009](docs/adr/0009-explain-in-the-collocation-service.md)) |
| S3 | ✅ Rank suggestions by meaning (LLM) | `/v1/rank` orders the corpus's suggestions for the learner's sentence; the LLM can only reorder ([ADR-0010](docs/adr/0010-rank-suggestions-by-meaning.md)) |
| S2 | Observability | OpenTelemetry traces across gateway → collocation → parser |

## 7. Test set (from real learner errors)

| Input | Expected |
|---|---|
| 泳ぎを学ぶ | flag; suggest 覚える／習う |
| 時間を切る | flag; 時間 + を + 切る is rare |
| 妻を会った | flag; 妻 + に + 会う is far more common (particle error) |
| 抽選を勝つ | flag; 勝つ is rare with 抽選 |
| 指図をくれる | flag; suggest 道を教える (shows a limit: the noun itself is wrong) |
| 宝くじに当たる | no flag |
| 泳ぎを覚える | no flag |
| 契約が終わる / 契約がまとまる | no flag for either (both natural, meanings differ) |
| 泳ぎを子どもの頃に覚えた | pairs 泳ぎ + を + 覚える (long distance; the rule-based fallback fails here) |
| 𠮷野さんが泳ぎを学ぶ | flag 泳ぎを学ぶ with offsets correct in UTF-16 (𠮷 is outside the BMP) |

Known limits to document: verb-only choices with no noun (帰ってもらう vs 送ってもらう),
and pairs where the noun is the wrong word.

## 8. Risks and open questions
- **Corpus licenses**: confirm Wikipedia and Tatoeba terms, and attribution in the UI.
- **Written bias**: Wikipedia overweights formal verbs. The register split is the
  mitigation. Consider adding another conversational source later.
- **Parser errors**: GiNZA will mis-attach some long sentences. Counts over millions of
  sentences tolerate noise, but example sentences may occasionally look wrong.
- **DB size**: a pair table from 5M sentences should fit in a few hundred MB.
  Prune pairs with freq < 2.
- **Large selections**: the extension can send whole paragraphs. Parser latency grows with
  input; mitigate with the gateway's size cap (one parser call per request).
- **Cost**: v1 has no LLM calls. The Explain stretch needs an API key and a per-IP
  limit.

## 9. Pitch (for README / résumé)
A learner-facing Japanese collocation checker. A Python pipeline parses millions of
sentences into noun‑particle‑verb statistics stored in Postgres. A Spring Boot service,
behind a Spring Cloud Gateway, scores user input against them using a Python GiNZA parser
service. A React web app and Chrome extension highlight unnatural pairings in
place, with native alternatives and real examples. An optional LLM layer explains
differences using only retrieved examples.
