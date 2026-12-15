// PROTOTYPE (milestone 6): three variants of the live editor, switched with ?variant=A|B|C.
// Fake data by default; &data=live calls the real collocation service. Throwaway: lives on
// the prototype/live-editor branch only.
import { HttpCollocationApi } from "@collocate/shared";
import { useEffect, useMemo, useState } from "react";

import "./prototype.css";
import { fakeApi } from "./fakeApi";
import * as A from "./VariantA";
import * as B from "./VariantB";
import * as C from "./VariantC";

const VARIANTS = {
  A: [A.name, A.VariantA],
  B: [B.name, B.VariantB],
  C: [C.name, C.VariantC],
} as const;
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const variant = params.get("variant");
  return {
    variant: (KEYS.includes(variant as Key) ? variant : "A") as Key,
    live: params.get("data") === "live",
  };
}

export function LiveEditorPrototype() {
  const [{ variant, live }, setState] = useState(readParams);
  const api = useMemo(
    () => (live ? new HttpCollocationApi(window.location.origin) : fakeApi),
    [live],
  );

  function go(next: { variant?: Key; live?: boolean }) {
    const state = { variant: next.variant ?? variant, live: next.live ?? live };
    const params = new URLSearchParams({ variant: state.variant });
    if (state.live) params.set("data", "live");
    window.history.replaceState(null, "", `?${params}`);
    setState(state);
  }
  const step = (by: number) =>
    go({
      variant: KEYS[(KEYS.indexOf(variant) + by + KEYS.length) % KEYS.length],
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
        return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const [label, Variant] = VARIANTS[variant];
  return (
    <>
      <Variant key={`${variant}-${live}`} api={api} />
      {import.meta.env.DEV && (
        <div className="switcher">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous variant"
          >
            ‹
          </button>
          <span>
            {variant} ({label})
          </span>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next variant"
          >
            ›
          </button>
          <button
            type="button"
            className="switcher-data"
            onClick={() => go({ live: !live })}
          >
            data: {live ? "live" : "fake"}
          </button>
        </div>
      )}
    </>
  );
}
