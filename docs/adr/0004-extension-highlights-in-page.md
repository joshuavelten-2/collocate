# Chrome extension checks a selection and highlights it in the page

> **Superseded (2026-12-15).** The extension is now Grammarly-like: it underlines pairs in text
> boxes as the learner types, not in a selection on demand (plan §2). A new ADR on how the
> overlay draws underlines in text boxes comes with milestone 6. The point about shipping no
> secrets still holds.

The extension's flow: the user selects a (possibly large) chunk of text, picks "Check collocations" from the context menu, unnatural pairs are highlighted in place, and clicking one shows suggestions in a popup next to it. The content script flattens the selection's text nodes into one string with a map from offsets back to DOM positions. The API returns offsets into that string ([ADR-0003](./0003-utf16-offsets.md)), and the content script maps them back to DOM Ranges.

## Considered options

- **Highlighting with the CSS Custom Highlight API (chosen)**: it colours Ranges without touching the page's DOM, so host pages can't break. The cost is that it emits no click events, so the content script hit-tests clicks against the highlighted ranges itself.
- **Wrapping pairs in `<mark>` elements**: it gets click events for free, but it mutates the host page's DOM and can break site scripts and layouts.

## Consequences

- The extension ships with no secrets, since anyone can unpack it. Abuse protection is the gateway's job (per-IP rate limiting, maximum request size).
- Large selections are sent whole. The parser service splits them into sentences and returns offsets into the full text, so the collocation service makes one parser call per request and never shifts offsets. The gateway enforces a size cap.
