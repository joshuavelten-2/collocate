# The parser service returns pairs, not tokens

The parser service owns the whole "Japanese text → (noun, particle, verb) pairs" step and returns only pairs with UTF-16 offsets ([ADR-0003](./0003-utf16-offsets.md)). The alternative was to return every GiNZA token with its dependency labels and do pair extraction in the collocation service. We rejected that because it would leak GiNZA's dependency-label vocabulary into the Spring service and double the contract's size. The cost is that changing the extraction rules means redeploying the parser, which is small.

## Consequences

- Pair extraction must be identical when building the corpus and when checking input, or lookups miss. The extraction rules live in one shared Python package used by both the pipeline and the parser service; they are never reimplemented.
