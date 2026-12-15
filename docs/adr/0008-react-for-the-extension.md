# The Chrome extension is React, like the web app

The extension's suggestion card, underlines and badge are the product, and the web app
shows the same card (the live editor prototype settled that: variant B on host pages,
variant A's card in the web app). Writing the extension in React lets both use one set of
components from `ui/`, developed and checked once, instead of the Svelte extension the plan
first chose.

## Considered options

- **React for both (chosen)**: one component library, one way to test it. The cost is
  about 45 KB of React in the extension, which loads from disk, not over the network.
- **Svelte for the extension**: smaller bundle and no runtime, but every shared component
  is written twice or reduced to plain DOM code.

## Consequences

- The extension renders inside a shadow root on other people's pages, so the theme CSS
  defines its variables on `:host` as well as `:root` (see `design/README.md`).
- If bundle size ever matters, Preact with its React compatibility layer is the fallback.
