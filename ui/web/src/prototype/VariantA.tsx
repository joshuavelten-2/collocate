// PROTOTYPE variant A, "Document": a writing page with a right rail of suggestion cards.
import {
  attribution,
  type CollocationApi,
  type Example,
} from "@collocate/shared";
import { useEffect, useRef, useState } from "react";

import { INITIAL_TEXT, type ProtoPair } from "./fakeApi";
import { pairKey, suggestionText, useLiveCheck } from "./liveCheck";
import { LiveTextarea } from "./LiveTextarea";

export const name = "Document";

export function VariantA({ api }: { api: CollocationApi }) {
  const live = useLiveCheck(api, INITIAL_TEXT);
  const [active, setActive] = useState<number>();
  const autoOpen = useRef(
    new URLSearchParams(window.location.search).has("open"),
  );
  useEffect(() => {
    if (autoOpen.current && live.issues[0]) {
      autoOpen.current = false;
      setActive(live.pairs.indexOf(live.issues[0]));
    }
  }, [live.issues, live.pairs]);
  const activePair = active === undefined ? undefined : live.pairs[active];

  return (
    <div className="a-page">
      <header className="a-top">
        <span className="brand">Collocate</span>
        <span className="a-status">
          {live.checking ? "Checking…" : "Up to date"}
        </span>
      </header>
      <div className="a-body">
        <main className="a-paper">
          <input
            className="a-title"
            defaultValue="週末の日記"
            aria-label="Title"
          />
          <LiveTextarea
            className="a-editor"
            ariaLabel="Your text"
            value={live.text}
            onChange={live.setText}
            pairs={live.pairs}
            active={active}
            onActivate={(i) => i !== undefined && setActive(i)}
          />
          <p className="a-hint">Try typing 宝くじを当たる or 時間を切れた.</p>
        </main>
        <aside className="a-rail">
          <div className="a-count">
            <span className="a-count-number">{live.issues.length}</span>
            <span>
              {live.issues.length === 1 ? "suggestion" : "suggestions"}
            </span>
          </div>
          {live.issues.length === 0 && (
            <p className="muted">Everything reads naturally.</p>
          )}
          <ul className="a-cards">
            {live.pairs.map((pair, index) =>
              pair.flagged ? (
                <li key={`${pairKey(pair)}-${pair.start}`}>
                  <Card
                    api={api}
                    text={live.text}
                    pair={pair}
                    open={activePair === pair}
                    onOpen={() => setActive(index)}
                    onApply={(s) => {
                      live.apply(pair, s);
                      setActive(undefined);
                    }}
                    onIgnore={() => {
                      live.ignore(pair);
                      setActive(undefined);
                    }}
                  />
                </li>
              ) : null,
            )}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function Card({
  api,
  text,
  pair,
  open,
  onOpen,
  onApply,
  onIgnore,
}: {
  api: CollocationApi;
  text: string;
  pair: ProtoPair;
  open: boolean;
  onOpen: () => void;
  onApply: (s: ProtoPair["suggestions"][number]) => void;
  onIgnore: () => void;
}) {
  const original = text.slice(pair.start, pair.end);
  const best = pair.suggestions[0];
  if (!open || !best) {
    return (
      <button type="button" className="a-card a-card-closed" onClick={onOpen}>
        <span className="dot" />
        <span lang="ja" className="strike">
          {original}
        </span>
        {best && (
          <span lang="ja" className="a-fix">
            {suggestionText(pair, best)}
          </span>
        )}
      </button>
    );
  }
  const max = Math.max(...pair.suggestions.map((s) => s.freq));
  return (
    <div className="a-card a-card-open">
      <p className="eyebrow">Unnatural pairing</p>
      <p className="a-headline" lang="ja">
        <span className="strike">{original}</span> →
      </p>
      <div className="a-options">
        {pair.suggestions.map((s) => (
          <button
            type="button"
            key={s.verb + s.particle}
            className="fix-button"
            lang="ja"
            onClick={() => onApply(s)}
          >
            {suggestionText(pair, s)}
          </button>
        ))}
      </div>
      <p className="a-why">
        Natives pair <b lang="ja">{pair.noun}</b> with these;{" "}
        <span lang="ja">
          {pair.noun}
          {pair.particle}
          {pair.verb}
        </span>{" "}
        {pair.freq === 0 ? "never appears" : `appears ${pair.freq}×`} in the
        corpus.
      </p>
      <ul className="bars">
        {pair.suggestions.map((s) => (
          <li key={s.verb + s.particle}>
            <span lang="ja">
              {s.particle}
              {s.verb}
            </span>
            <span className="bar">
              <span style={{ width: `${(s.freq / max) * 100}%` }} />
            </span>
            <span className="muted">{s.freq}</span>
          </li>
        ))}
        <li>
          <span lang="ja" className="strike-soft">
            {pair.particle}
            {pair.verb}
          </span>
          <span className="bar">
            <span style={{ width: `${(pair.freq / max) * 100}%` }} />
          </span>
          <span className="muted">{pair.freq}</span>
        </li>
      </ul>
      <Examples
        api={api}
        pair={{ noun: pair.noun, particle: best.particle, verb: best.verb }}
      />
      <button type="button" className="text-button" onClick={onIgnore}>
        Ignore
      </button>
    </div>
  );
}

function Examples({
  api,
  pair,
}: {
  api: CollocationApi;
  pair: { noun: string; particle: string; verb: string };
}) {
  const [examples, setExamples] = useState<Example[]>();
  const { noun, particle, verb } = pair;
  useEffect(() => {
    let live = true;
    api
      .examples({ noun, particle, verb }, { limit: 2 })
      .then((e) => live && setExamples(e));
    return () => {
      live = false;
    };
  }, [api, noun, particle, verb]);
  if (!examples) return <p className="muted">Loading examples…</p>;
  return (
    <ul className="examples">
      {examples.map((e) => {
        const { label, url } = attribution(e.source);
        return (
          <li key={e.source + e.sentence}>
            <span lang="ja">
              {e.sentence.slice(0, e.start)}
              <mark>{e.sentence.slice(e.start, e.end)}</mark>
              {e.sentence.slice(e.end)}
            </span>
            <span className="muted">
              {" "}
              — {url ? <a href={url}>{label}</a> : label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
