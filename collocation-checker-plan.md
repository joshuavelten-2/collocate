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

### Core features (v1)
1. **Check**: paste a sentence. Each noun + particle + verb pair is scored against a corpus.
   Rare or unseen pairs are highlighted.
2. **Suggest**: for a flagged pair, show the most common verbs for that noun + particle
   (e.g. 泳ぎを → 覚える, 習う, …) with frequency bars.
3. **Examples**: real corpus sentences for any pair, with the pair highlighted and the
   source shown.
4. **Register**: label each count as *written* (Wikipedia) or *conversational* (Tatoeba).

### Stretch
- **Explain** (AI): an LLM explains the difference between two pairs using *only* the
  retrieved example sentences, not its own knowledge. Pitch: "An LLM explains, the corpus
  decides."
- **Did you mean**: use embeddings to suggest verbs with similar meaning that are more
  common with that noun.
- **Chrome extension**: select text → right-click → "Check collocations" → popup.

### Not in scope
- Grammar checking (tense, conjugation, keigo).
- Choosing between two verbs that are both natural but mean different things (e.g.
  契約が終わる "the contract expires" vs 契約がまとまる "the deal is done"). Frequency
  can't tell intent. Show both pairs and their examples, and don't flag either.
- Live underlines as you type (Grammarly-style). That's 20+ h on its own.

## 3. Architecture

```
            ┌───────────────────────── offline, run once ─────────────────────────┐
            │  corpus (Wikipedia + Tatoeba)                                       │
            │     → Python pipeline (GiNZA dependency parse)                      │
            │     → extract (noun, particle, verb) by dictionary form             │
            │     → count, score (logDice), sample example sentences              │
            │     → SQLite file  ──────────────────────────────┐                  │
            └──────────────────────────────────────────────────┼──────────────────┘
                                                               ▼
 Web UI (React/Next.js) ─┐                           ┌───────────────────┐
                         ├──► Go API (main service) ─┤ SQLite (read-only)│
 Chrome ext (stretch) ───┘        │                  └───────────────────┘
                                  ▼
                       Python parse service (FastAPI + GiNZA)
                       POST /parse → pairs with character positions
```

- **Go API**: routing, lookups, ranking, rate limiting, CORS. Owns the public API.
- **Python parse service**: its only job is to parse the input sentence. GiNZA is
  Python-only, so it stays a separate small service.
- **Pipeline**: Python, run offline. It produces a single SQLite file that the Go service
  opens read-only.
- **Fallback, if you want a single service**: Go with Kagome (or Java with Sudachi)
  splits the words, and a rule pairs each noun + case particle with the next verb in the
  clause. It's simpler, but it misses long-distance pairs (泳ぎを子どもの頃に覚えた).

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

### Schema (SQLite)
```sql
lemma   (id INTEGER PK, text TEXT, pos TEXT, freq INTEGER)
pair    (id INTEGER PK, noun_id INT, particle TEXT, verb_id INT,
         freq INTEGER, freq_written INTEGER, freq_conv INTEGER, logdice REAL)
example (id INTEGER PK, pair_id INT, sentence TEXT, source TEXT,
         start INT, end INT)            -- positions of the pair, for highlighting
CREATE INDEX pair_np ON pair(noun_id, particle);
CREATE INDEX pair_npv ON pair(noun_id, particle, verb_id);
```

### Scoring
- **logDice** (also used by Sketch Engine). It's stable across corpus sizes and doesn't
  overrate rare words:
  `logDice = 14 + log2( 2·f(noun,particle,verb) / (f(noun,particle) + f(verb)) )`
- **Flag** a pair if it isn't in the corpus (or below a minimum frequency), or if its
  logDice is well below the best alternative for the same noun + particle. Tune the
  threshold on the test set in §7.

## 5. API

### Go API (public)
```
POST /v1/check      { "text": "泳ぎを学ぶのは難しい" }
→ { "pairs": [ { "start": 0, "end": 5, "noun": "泳ぎ", "particle": "を",
                 "verb": "学ぶ", "freq": 3, "logdice": 1.2, "flagged": true,
                 "suggestions": [ {"verb":"覚える","freq":812,"logdice":9.4},
                                  {"verb":"習う","freq":640,"logdice":8.9} ] } ] }

GET  /v1/suggest?noun=泳ぎ&particle=を&limit=10
GET  /v1/examples?noun=泳ぎ&particle=を&verb=覚える&register=conv&limit=5
POST /v1/explain    (stretch) { "a": {...pair}, "b": {...pair} }
```
`start`/`end` are **character positions in the input**. Any client (web, extension) can
highlight without parsing again. Design this in from day one.

### Python parse service (internal)
```
POST /parse { "text": "..." } → { "pairs": [ {noun, particle, verb, start, end} ] }
```

## 6. Milestones (~30 h)

| # | Milestone | Done when | Est. |
|---|---|---|---|
| 0 | Repo setup | Monorepo (`pipeline/`, `parser/`, `api/`, `web/`), docker-compose, CI running lint and tests | 2 h |
| 1 | Pipeline on Tatoeba | SQLite built from Tatoeba; `泳ぎ を 覚える` has a count | 4 h |
| 2 | Pipeline on Wikipedia sample | 2–5M sentences parsed, logDice computed, register split | 5 h |
| 3 | Parse service | `/parse` returns pairs with correct positions; unit tests | 2 h |
| 4 | Go API | `/check`, `/suggest`, `/examples` against SQLite; table-driven tests | 5 h |
| 5 | Web UI | Paste → highlights → click for suggestions + examples | 7 h |
| 6 | Evaluation | Test set in §7 runs as an automated test; threshold tuned; results in README | 2 h |
| 7 | Deploy | Public URL (Fly.io / Render), rate limiting, README with demo GIF | 3 h |
| S1 | Explain (LLM, grounded in examples) | Explanation quotes only retrieved examples | +3 h |
| S2 | Chrome extension (select → check) | Right-click menu + popup, calls the public API | +5 h |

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

Known limits to document: verb-only choices with no noun (帰ってもらう vs 送ってもらう),
and pairs where the noun is the wrong word.

## 8. Risks and open questions
- **Corpus licenses**: confirm Wikipedia and Tatoeba terms, and attribution in the UI.
- **Written bias**: Wikipedia overweights formal verbs. The register split is the
  mitigation. Consider adding another conversational source later.
- **Parser errors**: GiNZA will mis-attach some long sentences. Counts over millions of
  sentences tolerate noise, but example sentences may occasionally look wrong.
- **DB size**: a pair table from 5M sentences should fit in a few hundred MB of SQLite.
  Prune pairs with freq < 2.
- **Cost**: v1 has no LLM calls. The Explain stretch needs an API key and a per-IP
  limit.

## 9. Pitch (for README / résumé)
A learner-facing Japanese collocation checker. A Python pipeline parses millions of
sentences into noun‑particle‑verb statistics, a Go API scores user input against them,
and a React UI shows unnatural pairings with native alternatives and real examples.
An optional LLM layer explains differences using only retrieved examples.
