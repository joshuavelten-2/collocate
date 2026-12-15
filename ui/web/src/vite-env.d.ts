/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the collocation service is; defaults to the page's own origin. */
  readonly VITE_API_URL?: string;
}
