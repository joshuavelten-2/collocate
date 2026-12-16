# Suggestions are ranked by meaning: the corpus proposes, the LLM reorders

The corpus ranks a pair's suggestions by logDice: how strongly natives pair the words. It
can't tell which suggestion keeps what the learner's sentence means. For 泳ぎを学ぶ it
offers 覚える (learn) and 教える (teach), both natural; only the sentence decides, e.g.
先生は子どもたちに泳ぎを学ぶ wants 教える. Counts of 2 and 3 are noise either way.

`POST /v1/rank` takes the sentence and the pair. The service fetches the same suggestions
`/v1/check` gives, with each one's count, logDice and an example sentence, and an LLM
(Claude Haiku, low effort) returns an order of their numbers. The card asks for it when it
opens and shows "Best fit for your sentence first".

## Guard rails

- **The LLM can only reorder.** An answer that drops, adds or repeats a candidate is
  ignored and the corpus's order stands, so it can never suggest a pairing natives don't
  write. That also makes prompt injection in the sentence harmless: the only output is an
  order.
- **Ranking never fails the card.** If the model is unavailable, the corpus's order comes
  back with `byMeaning: false`.
- **It runs when the card opens, not on every check,** so live underlines stay as fast as
  before. Each sentence and pair is ranked once and cached.

## Considered options

- **Rank inside `/v1/check`**: one request, but an LLM call per flagged pair on every
  keystroke pause, adding a second or two to every underline.
- **Embeddings ("did you mean" in the plan)**: verbs close in meaning to the learner's.
  Measures closeness to the learner's verb, which may itself be the mistake; the sentence
  is what shows the meaning (see the prompt's rule to read who does what for whom).

## Consequences

- `make llm-eval` checks sentences where the context, not the verb, decides (6 of 6 at
  the time of writing), alongside the explanation cases.
- Explain and rank share the `llm` package (`LanguageModel`, one Claude implementation,
  `collocate.llm.*` settings), so the provider is still swapped in one place.
