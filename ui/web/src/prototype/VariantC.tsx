// PROTOTYPE variant C, "Review": every fix floats above its underline; a bar walks through
// them one at a time from the keyboard.
import type { CollocationApi } from "@collocate/shared";
import { useEffect, useState } from "react";

import { INITIAL_TEXT } from "./fakeApi";
import { suggestionText, useLiveCheck } from "./liveCheck";
import { LiveTextarea } from "./LiveTextarea";

export const name = "Review";

export function VariantC({ api }: { api: CollocationApi }) {
  const live = useLiveCheck(api, INITIAL_TEXT);
  const [cursor, setCursor] = useState(0);
  const issues = live.issues;
  const current = issues[Math.min(cursor, issues.length - 1)];
  const currentIndex = current ? live.pairs.indexOf(current) : undefined;

  function accept() {
    if (current?.suggestions[0]) live.apply(current, current.suggestions[0]);
  }
  function skip() {
    setCursor((c) => (issues.length ? (c + 1) % issues.length : 0));
  }
  function acceptAll() {
    // Right to left, so earlier offsets stay valid.
    let text = live.text;
    for (const p of [...issues].sort((a, b) => b.start - a.start)) {
      const s = p.suggestions[0];
      if (s)
        text =
          text.slice(0, p.start) + suggestionText(p, s) + text.slice(p.end);
    }
    live.setText(text);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        accept();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        skip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="c-page">
      <header className="c-top">
        <span className="brand">Collocate</span>
        <span className="muted">
          {live.checking ? "Checking…" : `${issues.length} to review`}
        </span>
      </header>
      <LiveTextarea
        className="c-editor"
        ariaLabel="Your text"
        value={live.text}
        onChange={live.setText}
        pairs={live.pairs}
        active={currentIndex}
        onActivate={(i) => {
          const at = i === undefined ? -1 : issues.indexOf(live.pairs[i]!);
          if (at >= 0) setCursor(at);
        }}
      >
        {(rects) =>
          live.pairs.map((p, i) => {
            const rect = rects.get(i);
            const s = p.suggestions[0];
            if (!p.flagged || !rect || !s) return null;
            return (
              <button
                key={`${p.start}-${p.end}`}
                type="button"
                className={`ghost ${i === currentIndex ? "is-current" : ""}`}
                style={{
                  left: Math.min(
                    rect.left,
                    (rects.get(-1)?.right ?? 9999) - 110,
                  ),
                  top: rect.top - 22,
                }}
                lang="ja"
                onClick={() => live.apply(p, s)}
                title="Apply"
              >
                {suggestionText(p, s).slice(p.noun.length)}
              </button>
            );
          })
        }
      </LiveTextarea>
      <div className="c-bar" role="region" aria-label="Review">
        {current?.suggestions[0] ? (
          <>
            <span className="c-step">
              {Math.min(cursor, issues.length - 1) + 1} / {issues.length}
            </span>
            <span lang="ja" className="c-change">
              <span className="strike">
                {live.text.slice(current.start, current.end)}
              </span>
              <span className="arrow">→</span>
              <b>{suggestionText(current, current.suggestions[0])}</b>
            </span>
            <span className="muted c-why">
              seen {current.suggestions[0].freq}× vs {current.freq}×
            </span>
            <button type="button" className="fix-button" onClick={accept}>
              Accept <kbd>Alt ⏎</kbd>
            </button>
            <button type="button" className="text-button" onClick={skip}>
              Skip <kbd>Alt ↓</kbd>
            </button>
            <button type="button" className="text-button" onClick={acceptAll}>
              Accept all
            </button>
          </>
        ) : (
          <span>Nothing to review: every pairing reads naturally.</span>
        )}
      </div>
    </div>
  );
}
