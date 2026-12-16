import {
  DEBOUNCE_MS,
  HighlightedTextarea,
  IssueRow,
  SuggestionCard,
  useExamples,
  useExplanation,
  useLiveCheck,
  useRanking,
  type CardSuggestion,
  type CheckStatus,
} from "@collocate/components";
import {
  pairId,
  pairText,
  sentenceAround,
  type CheckedPair,
  type CollocationApi,
} from "@collocate/shared";
import { useEffect, useRef, useState } from "react";

import styles from "./App.module.css";
import { ThemePicker } from "./ThemePicker";

/** Identifies one occurrence of a pair across checks of the same text. */
type OccurrenceKey = `${number}:${string}`;

const keyOf = (pair: CheckedPair): OccurrenceKey =>
  `${pair.start}:${pairId(pair)}`;

/**
 * The live editor: a page to write on, with pairs underlined as the learner types and a
 * rail of suggestions beside it. Clicking an underline or a suggestion opens its card.
 *
 * @param props.api The collocation service.
 * @param props.initialText The text to start with, e.g. from a shared link.
 * @param props.debounceMs How long typing must pause before a check.
 */
export function App({
  api,
  initialText = "",
  debounceMs = DEBOUNCE_MS,
}: {
  api: CollocationApi;
  initialText?: string;
  debounceMs?: number;
}) {
  const live = useLiveCheck(api, initialText, debounceMs);
  const [activeKey, setActiveKey] = useState<OccurrenceKey>();
  const activeIndex = live.pairs.findIndex((p) => keyOf(p) === activeKey);
  const active = activeIndex < 0 ? undefined : live.pairs[activeIndex];
  const issues = live.pairs.filter((pair) => pair.flagged);
  // The rail lists flagged pairs; a pair the corpus can't judge shows only while open.
  const shown = live.pairs.filter((pair) => pair.flagged || pair === active);

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <h1 className={styles.brand}>Collocate</h1>
        <div className={styles.topEnd}>
          <Status status={live.status} />
          <ThemePicker />
        </div>
      </header>

      <div className={styles.body}>
        <main className={styles.paper}>
          <HighlightedTextarea
            className={styles.editor}
            label="Your text"
            placeholder="Write or paste Japanese here. Try 宝くじを当たる or 泳ぎを学ぶ."
            value={live.text}
            onChange={(next) => {
              live.setText(next);
              setActiveKey(undefined);
            }}
            pairs={live.pairs}
            activeIndex={active ? activeIndex : undefined}
            onPairClick={(index) => {
              const pair = live.pairs[index];
              if (pair) {
                setActiveKey(keyOf(pair));
              }
            }}
          />
        </main>

        <aside className={styles.rail} aria-label="Suggestions">
          <p className={styles.count}>
            <span className={styles.countNumber}>{issues.length}</span>{" "}
            {issues.length === 1 ? "suggestion" : "suggestions"}
          </p>
          {live.status.state === "failed" && (
            <p className={styles.error} role="alert">
              {live.status.message}
            </p>
          )}
          {live.status.state === "empty" && (
            <p className={styles.note}>
              Each noun + particle + verb you write is looked up in a corpus of
              real Japanese sentences. Pairings natives rarely use are
              underlined, with what they write instead.
            </p>
          )}
          {live.status.state === "checked" && issues.length === 0 && (
            <p className={styles.note}>Everything reads naturally.</p>
          )}
          <ul className={styles.cards}>
            {shown.map((pair) => (
              <li key={keyOf(pair)}>
                {pair === active ? (
                  <OpenCard
                    api={api}
                    original={live.text.slice(pair.start, pair.end)}
                    sentence={sentenceAround(live.text, pair.start, pair.end)}
                    pair={pair}
                    onApply={(suggestion) => {
                      live.apply(pair, suggestion);
                      setActiveKey(undefined);
                    }}
                    onIgnore={() => {
                      live.ignore(pair);
                      setActiveKey(undefined);
                    }}
                  />
                ) : (
                  <IssueRow
                    original={live.text.slice(pair.start, pair.end)}
                    suggestion={
                      pair.suggestions[0] &&
                      pairText({ noun: pair.noun, ...pair.suggestions[0] })
                    }
                    onOpen={() => setActiveKey(keyOf(pair))}
                  />
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <footer className={styles.footer}>
        Counts and example sentences come from{" "}
        <a href="https://tatoeba.org/">Tatoeba</a>, licensed{" "}
        <a href="https://creativecommons.org/licenses/by/2.0/fr/">
          CC BY 2.0 FR
        </a>
        .
      </footer>
    </div>
  );
}

const STATUS_LABEL: Record<CheckStatus["state"], string> = {
  empty: "",
  checking: "Checking…",
  checked: "Up to date",
  failed: "Not checked",
};

function Status({ status }: { status: CheckStatus }) {
  const label = STATUS_LABEL[status.state];
  return (
    <span className={styles.status} role="status">
      {label}
    </span>
  );
}

/**
 * A pair's card, open in the rail. Its suggestions are sorted for the sentence first; then
 * it shows examples of the best one and, on request, an explanation of it.
 */
function OpenCard({
  api,
  original,
  sentence,
  pair,
  onApply,
  onIgnore,
}: {
  api: CollocationApi;
  original: string;
  sentence: string;
  pair: CheckedPair;
  onApply: (suggestion: CardSuggestion) => void;
  onIgnore: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ranking = useRanking(
    api,
    pair.flagged && pair.suggestions.length > 1 ? sentence : undefined,
    pair,
  );
  const suggestions =
    ranking?.status === "ranked"
      ? ranking.ranking.suggestions
      : pair.suggestions;
  const ordering =
    ranking?.status === "sorting"
      ? "sorting"
      : ranking?.status === "ranked" && ranking.ranking.byMeaning
        ? "byMeaning"
        : "byCorpus";
  // Wait for the order, so examples aren't loaded for a suggestion that then moves down.
  const best =
    pair.flagged && ordering !== "sorting" ? suggestions[0] : undefined;
  const examples = useExamples(
    api,
    best && { noun: pair.noun, particle: best.particle, verb: best.verb },
  );
  const explanation = useExplanation(api, best && pair, best);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  return (
    <div ref={ref} className={styles.openCard}>
      <SuggestionCard
        original={original}
        pair={pair}
        suggestions={suggestions}
        ordering={ordering}
        examples={examples}
        explanation={explanation.state}
        onExplain={best && explanation.request}
        defaultExpanded
        onApply={onApply}
        onIgnore={onIgnore}
      />
    </div>
  );
}
