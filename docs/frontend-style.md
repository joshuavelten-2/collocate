# Frontend style

How TypeScript and React are written in `ui/`. ESLint (`strictTypeChecked` +
`stylisticTypeChecked`) and `tsc` (`strict`, `noUncheckedIndexedAccess`) enforce most of
it; `pnpm lint` runs both.

## Packages

| Package | Holds | May depend on |
|---|---|---|
| `@collocate/shared` | API client and generated types, theme tokens, pure logic (highlighting, edit-following, verdicts). No React | nothing of ours |
| `@collocate/components` | React components and hooks used by both the web app and the extension | `shared` |
| `@collocate/web` | The web app: page layout and wiring only | `shared`, `components` |

Anything the extension will also need belongs in `components` or `shared`, not `web`.
Components are presentational: data in through props, actions out through callbacks, no
API calls. Talking to the service happens in hooks (`useLiveCheck`, `useExamples`) that
take a `CollocationApi`, so tests pass a fake.

## Types

- **One source of truth.** API shapes come from `shared/src/schema.ts`, generated from the
  service's OpenAPI spec (`make api-spec`). Never retype them by hand: derive with `Pick`,
  `Omit` or indexed access (`CardPair = Pick<CheckedPair, …>`).
- **Unions for state.** A state with variants is a discriminated union
  (`ExamplesState`, `CheckStatus`), not a bag of optional fields and booleans.
- **No `as` to silence the compiler.** Narrow `unknown` with a type guard
  (`isThemeChoice(value): value is ThemeChoice`). The exceptions: a brand's constructor
  (`pairId`), and typing parsed JSON in tests.
- **No `!` in source.** Handle the missing case (`const pair = pairs[i]; if (pair) …`).
  Tests and stories may use it.
- **Brand ids that mustn't mix with other strings** (`PairId`), and make lookup tables
  exhaustive with `Record<Union, …>` so a new variant fails to compile until handled.
- Props are typed inline on the component; reach them from outside with
  `ComponentProps<typeof X>`. Export a named type only when other code builds values of it.

## Styling

CSS modules, one per component. Only the theme's variables from `design/` (see
`design/README.md`): no colours or font sizes in `ui/`. Check light and dark in Storybook.

## Docs and tests

- Every exported function, component and hook has a doc comment saying what it does,
  with `@param` for each argument (`props.x` for props) and `@returns`.
- Components get a story per state; behaviour gets a Vitest + Testing Library test that
  queries by role and accessible name, the way a learner or a screen reader finds things.
