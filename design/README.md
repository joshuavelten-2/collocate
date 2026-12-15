# Design decisions

Colours, themes and type for everything Collocate draws: the web app and the Chrome
extension. **This folder is the only place these are decided.** The CSS in `ui/` is
generated from it; don't write colours or font sizes anywhere else, use the variables.

| File | Decides |
|---|---|
| [`themes.json`](themes.json) | The brand colours, every colour role, each theme's value for each role, shadows, and the contrast every theme must pass |
| [`typography.json`](typography.json) | The font stack and the type styles |
| [`layout.json`](layout.json) | Spacing, corner radii, motion, and how pair underlines are drawn |

To see the components in every state and theme (toolbar: Light, Dark, Side by side), run
`make storybook`.

After changing any of them, run `make theme` (writes `ui/shared/src/theme.css` and
`theme.ts`). CI fails if the generated files are stale or a theme fails its contrast checks.

## Brand

Two colours: **sand `#ebd999`** and **forest `#00592e`**.

- **Light theme**: sand-tinted page, forest for headings, links and buttons. Sand is a
  background only, never text (1.41:1 on white).
- **Dark theme**: near-black forest page, sand for headings, links and buttons (forest
  text on a sand button, as in light's band).

## Colour roles

Components use **roles**, never raw colours or brand names: `var(--color-brand)`, not
`#00592e` or `--forest`. A theme is a value for every role, so a new theme can't miss one.
The roles and what each is for are listed in `themes.json`. The ones that carry meaning:

| Role | Means |
|---|---|
| `flag` | A **flagged pair**: natives rarely write it. A solid underline in the text |
| `unjudged` | **Not enough data** to judge the pair. A dotted underline |
| `bar` on `brand-subtle` | How often natives write a suggestion (frequency bars) |
| `error` | The service failed, not the learner |

A pair the corpus has seen gets no mark at all: only what needs attention is underlined.

## Themes

`light` (the default) and `dark`. The page follows the system setting until the learner
picks one; the choice is the `data-theme` attribute on `<html>` (the web app) or on the
extension's shadow host. The generated CSS defines every variable on both `:root` and
`:host`, because the extension draws inside a shadow root on other people's pages, where
their `:root` is not ours.

**Adding a theme**: add an entry under `themes` with a value for every role and both
shadows, run `make theme`, and fix whatever the contrast test reports.

**Contrast**: every theme must pass the pairs in `themes.json`'s `contrast` list: 4.5:1
for text (WCAG AA), 3:1 for underlines and bars.

## Type

- **One font stack, no web font.** Noto Sans JP where installed, then each OS's own
  Japanese UI font (Hiragino on macOS, Yu Gothic UI or Meiryo on Windows). The extension
  can't load a multi-megabyte Japanese font into every page, and the web app matches it.
- **`editor`** is the learner's text: 20px with line height 2, room for underlines
  between lines, and a little letter spacing, which reads better in Japanese.
- **`eyebrow`** is the small uppercase label on a suggestion card
  ("NATIVES RARELY WRITE THIS").

## Where the old palette went

The first palette (sand-50, forest-500, …) is now the light theme, under role names:
sand-50 → `page`, sand → `band`, forest → `brand`, forest-500 → `bar`, ink → `text`,
flag-100 → `flag-subtle`, and so on.
