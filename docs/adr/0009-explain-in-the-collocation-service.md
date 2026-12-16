# Explanations: the corpus decides, the LLM explains, inside the collocation service

`POST /v1/explain` has an LLM (Claude) explain why natives write a suggestion instead of
the learner's pair. The plan put this in a separate explain service, to keep the API key,
cost and rate limits apart. It lives in the collocation service instead, in its own
`explain` package, because the evidence it needs (counts and example sentences) is that
service's data, and the web app and the extension then keep one API and one generated client.

## How it stays grounded

1. The service, not the client, gathers the evidence: both pairs' counts and up to four
   example sentences of each, numbered. It only explains a suggestion the corpus would make
   (seen at least `min-suggestion-freq` times), so the endpoint can't be used to make the
   LLM write about arbitrary text.
2. The model gets fixed instructions and that evidence, and answers in a fixed shape
   (structured output): the explanation and the numbers of the examples it cites.
3. `GroundingCheck` rejects a draft that cites an example it wasn't given, cites nothing
   when examples exist, or writes any Japanese (two characters or more) that isn't in the
   pairs or the example sentences. A rejected draft is retried once, with the problems
   named; if that fails too, the learner sees "couldn't explain", never an ungrounded draft.
4. An explanation depends only on the two pairs, so each is written once and cached.

## Considered options

- **A package in the collocation service (chosen)**: no extra service to deploy, direct
  access to the evidence, one OpenAPI spec. The key is still only on the server; the
  gateway's per-IP rate limit (milestone 10) caps cost.
- **A separate explain service (the plan's first choice)**: isolates the key and its
  failures, at the cost of a second service, an HTTP hop for the evidence, and a second
  spec. The `LanguageModel` interface is the seam if this is ever needed.
- **The extension calls the LLM itself with the user's key**: no server cost, but every
  user needs an API key, and the prompt and grounding check would be duplicated in
  TypeScript. Rejected: the product is for learners, not developers.

## Consequences

- One hosted API key (the owner's) pays for every explanation; caching and the rate limit
  keep that small. With no `ANTHROPIC_API_KEY` the endpoint answers 503 and the rest of the
  service works, so tests and CI need no key.
- The provider sits behind `LanguageModel` (shared with ranking, ADR-0010); switching
  model is a property (`collocate.llm.model`), switching provider is one new class.
- The cache is in memory and keyed on the pairs only: after loading a new corpus build,
  restart the service (or call `clearCache`).
