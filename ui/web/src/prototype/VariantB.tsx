// PROTOTYPE variant B, "In the wild": what the extension feels like on someone else's site.
// The host page is deliberately generic; only the underlines, badge and card are ours.
import type { CollocationApi } from "@collocate/shared";
import { useEffect, useRef, useState } from "react";

import { INITIAL_TEXT } from "./fakeApi";
import { suggestionText, useLiveCheck } from "./liveCheck";
import { LiveTextarea, type MarkRect } from "./LiveTextarea";

export const name = "In the wild (extension)";

export function VariantB({ api }: { api: CollocationApi }) {
  const live = useLiveCheck(api, INITIAL_TEXT);
  const [open, setOpen] = useState<{ index: number; rect: MarkRect }>();
  const [listOpen, setListOpen] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const pair = open ? live.pairs[open.index] : undefined;
  const autoOpen = useRef(
    new URLSearchParams(window.location.search).has("open"),
  );
  useEffect(() => {
    const first = live.issues[0];
    if (!autoOpen.current || !first) return;
    const index = live.pairs.indexOf(first);
    const timer = setTimeout(() => {
      const mark = document.querySelector(`.b-editor [data-pair="${index}"]`);
      const wrap = document.querySelector(".b-editor");
      if (!mark || !wrap) return;
      const m = mark.getBoundingClientRect();
      const w = wrap.getBoundingClientRect();
      autoOpen.current = false;
      setOpen({
        index,
        rect: {
          left: m.left - w.left,
          right: m.right - w.left,
          top: m.top - w.top,
          bottom: m.bottom - w.top,
        },
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [live.issues, live.pairs]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        if (!(e.target as HTMLElement).closest(".lt-input")) setOpen(undefined);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="b-host">
      <div className="b-site-header">
        <span className="b-site-logo">● Language Exchange</span>
        <span className="b-site-nav">Inbox · Partners · Settings</span>
      </div>
      <div className="b-compose">
        <h2>New message</h2>
        <label>
          To <input defaultValue="Yuki (tutor)" />
        </label>
        <label>
          Subject <input defaultValue="先週のこと" />
        </label>
        <div className="b-field">
          <LiveTextarea
            className="b-editor"
            ariaLabel="Message"
            value={live.text}
            onChange={live.setText}
            pairs={live.pairs}
            active={open?.index}
            onActivate={(index, rect) => {
              setShowWhy(false);
              setOpen(
                index !== undefined && rect ? { index, rect } : undefined,
              );
            }}
          >
            {() => {
              return pair && open ? (
                <div
                  ref={cardRef}
                  className="pop"
                  style={{
                    left: Math.max(0, open.rect.left - 12),
                    top: open.rect.bottom + 8,
                  }}
                  role="dialog"
                  aria-label="Suggestion"
                >
                  {pair.flagged ? (
                    <>
                      <p className="eyebrow">Natives rarely write this</p>
                      <p className="pop-line" lang="ja">
                        <span className="strike">
                          {live.text.slice(pair.start, pair.end)}
                        </span>
                      </p>
                      <div className="pop-fixes">
                        {pair.suggestions.map((s) => (
                          <button
                            key={s.particle + s.verb}
                            type="button"
                            className="fix-button"
                            lang="ja"
                            onClick={() => {
                              live.apply(pair, s);
                              setOpen(undefined);
                            }}
                          >
                            {suggestionText(pair, s)}
                          </button>
                        ))}
                      </div>
                      {showWhy && (
                        <p className="pop-why">
                          In the corpus:{" "}
                          <span lang="ja">
                            {pair.noun}
                            {pair.particle}
                            {pair.verb}
                          </span>{" "}
                          {pair.freq}×
                          {pair.suggestions.map((s) => (
                            <span key={s.verb + s.particle} lang="ja">
                              {" "}
                              · {pair.noun}
                              {s.particle}
                              {s.verb} {s.freq}×
                            </span>
                          ))}
                        </p>
                      )}
                      <div className="pop-actions">
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setShowWhy((v) => !v)}
                        >
                          {showWhy ? "Hide counts" : "Why?"}
                        </button>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => {
                            live.ignore(pair);
                            setOpen(undefined);
                          }}
                        >
                          Ignore
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="eyebrow">Not enough data</p>
                      <p className="pop-why">
                        The corpus has too few sentences with{" "}
                        <span lang="ja">{pair.noun}</span> to judge this.
                      </p>
                    </>
                  )}
                </div>
              ) : null;
            }}
          </LiveTextarea>
          <button
            type="button"
            className={`badge ${live.issues.length ? "has-issues" : ""} ${live.checking ? "is-checking" : ""}`}
            aria-label={`${live.issues.length} suggestions`}
            onClick={() => setListOpen((v) => !v)}
          >
            {live.issues.length || "✓"}
          </button>
          {listOpen && (
            <div className="b-list">
              <p className="eyebrow">
                Collocate · {live.issues.length} suggestions
              </p>
              {live.issues.map((p) => (
                <p key={p.start} lang="ja">
                  <span className="strike">
                    {live.text.slice(p.start, p.end)}
                  </span>{" "}
                  →{" "}
                  <b>
                    {p.suggestions[0] && suggestionText(p, p.suggestions[0])}
                  </b>
                </p>
              ))}
            </div>
          )}
        </div>
        <div className="b-actions">
          <button type="button" className="b-send">
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
