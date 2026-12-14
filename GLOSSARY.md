# Collocation Checker

A tool that shows Japanese learners which word pairings in their writing native writers rarely use, and what natives use instead, based on corpus counts.

## Language

**Pair**:
One noun + case particle + verb (or adjective), by dictionary form, such as 泳ぎ・を・覚える. The unit that is counted, scored and checked.
_Avoid_: Collocation (for any pair), triple, phrase, combination

**Collocation**:
A pair that native writers use often. What the tool suggests, not every pair it sees.
_Avoid_: Pair (when the commonness matters)

**Flagged pair**:
A pair in the learner's text that is rare or missing in the corpus compared with the best alternative for the same noun. It is highlighted for the learner.
_Avoid_: Error, mistake, wrong pair

**Suggestion**:
A collocation offered in place of a flagged pair. It keeps the noun and changes the particle, the verb, or both (妻を会う → 妻に会う; 泳ぎを学ぶ → 泳ぎを覚える).
_Avoid_: Correction, fix, alternative

**Example**:
A real corpus sentence containing a pair, shown with the pair highlighted and its source attributed.
_Avoid_: Sample, citation

**Register**:
Whether a count comes from written text (Wikipedia) or conversational text (Tatoeba).
_Avoid_: Style, domain, genre

**Corpus build**:
One complete run of the pipeline over the source corpora. Exactly one build is live at a time.
_Avoid_: Snapshot, dataset version
