# Character offsets are UTF-16 code units

Every `start`/`end` offset in the public API counts UTF-16 code units, which is how JavaScript and Java count string positions. Python counts code points instead, so for any character outside the Basic Multilingual Plane (rare kanji like 𠮷, emoji) the two disagree, and every highlight after such a character would shift by one. The parser service converts GiNZA's code-point offsets to UTF-16 before responding, so no client ever has to convert.

## Consequences

- The test set must include input with a non-BMP character before a flagged pair.
