# Separate Python parser service behind the Java collocation service

The collocation service (Spring Boot) makes every domain decision: lookups, scoring, flagging, suggestions. It calls a separate Python parser service once per request to turn raw text into pairs, because GiNZA's dependency parsing exists only in Python. The dependency is deliberately narrow: one direction (collocation → parser), one call per request, one endpoint, and no shared database. The parser knows nothing about the corpus or scores.

## Considered options

- **Everything in Python**: a single service with no internal call, but Spring Boot is left with no real role, and learning Spring is a goal of the project.
- **Everything in Java (Sudachi + a "next verb in the clause" rule)**: a single service, but it misses long-distance pairs (泳ぎを子どもの頃に覚えた), which is a core test case.
