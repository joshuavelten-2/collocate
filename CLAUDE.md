# collocate

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `joshuavelten-2/collocate`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Design

Colours, themes and fonts are decided in `design/` at the repo root (start with `design/README.md`). UI code uses only the CSS variables generated from it (`make theme`); never hard-code a colour or font size in `ui/`.

### Frontend code

TypeScript and React conventions for `ui/` (packages, types, styling, tests) are in `docs/frontend-style.md`.
