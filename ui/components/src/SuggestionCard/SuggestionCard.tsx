import { pairText } from "@collocate/shared";
import { useId, useState } from "react";

import base from "../base.module.css";
import { ExampleList } from "../ExampleList/ExampleList";
import { FrequencyBars } from "../FrequencyBars/FrequencyBars";
import type { CardPair, CardSuggestion, ExamplesState } from "../types";
import styles from "./SuggestionCard.module.css";

/**
 * What the corpus says about one pair of the learner's text. For a flagged pair: the
 * collocations natives write instead, each applied with one click, and on "Why?" the
 * counts behind it and example sentences. For a pair the corpus can't judge: a note
 * saying so. The same card opens under a word in the extension and in the web app's rail.
 *
 * @param props.original The learner's text of the pair, e.g. 泳ぎを学んだ.
 * @param props.pair The pair's dictionary forms and verdict.
 * @param props.suggestions What natives write instead, strongest first.
 * @param props.examples Examples of the strongest suggestion, shown on "Why?".
 * @param props.defaultExpanded Show the counts and examples from the start.
 * @param props.onApply Puts a suggestion in place of the pair.
 * @param props.onIgnore Hides this pair's card and underline.
 */
export function SuggestionCard({
  original,
  pair,
  suggestions,
  examples,
  defaultExpanded = false,
  onApply,
  onIgnore,
}: {
  original: string;
  pair: CardPair;
  suggestions: readonly CardSuggestion[];
  examples?: ExamplesState;
  defaultExpanded?: boolean;
  onApply?: (suggestion: CardSuggestion) => void;
  onIgnore?: () => void;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const detailsId = useId();
  const best = suggestions[0];

  if (!pair.flagged || !best) {
    return (
      <section
        className={`${styles.card} ${styles.unjudged}`}
        aria-label="Not enough data"
      >
        <p className={`${base.eyebrow} ${styles.eyebrowMuted}`}>
          Not enough data
        </p>
        <p className={styles.note}>
          The corpus has too few sentences with{" "}
          <span lang="ja">{pair.noun}</span> to judge{" "}
          <span lang="ja">{original}</span>.
        </p>
        {onIgnore && (
          <div className={styles.actions}>
            <span />
            <button
              type="button"
              className={base.textButton}
              onClick={onIgnore}
            >
              Ignore
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className={styles.card} aria-label="Suggestion">
      <p className={`${base.eyebrow} ${styles.eyebrowFlag}`}>
        Natives rarely write this
      </p>
      <p className={styles.original} lang="ja">
        <del>{original}</del>
      </p>
      <div className={styles.fixes}>
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.particle + suggestion.verb}
            type="button"
            className={base.fixButton}
            lang="ja"
            onClick={() => onApply?.(suggestion)}
          >
            {suggestion.replacement ??
              pairText({ noun: pair.noun, ...suggestion })}
          </button>
        ))}
      </div>

      {expanded && (
        <div id={detailsId} className={styles.details}>
          <p className={styles.note}>
            Natives pair <span lang="ja">{pair.noun}</span> with these.{" "}
            <span lang="ja">{pairText(pair)}</span>{" "}
            {pair.freq === 0
              ? "isn't in the corpus."
              : `appears only ${timesSeen(pair.freq)}.`}
          </p>
          <FrequencyBars
            rows={[
              ...suggestions.map((s) => ({
                label: `${s.particle}${s.verb}`,
                freq: s.freq,
              })),
              {
                label: `${pair.particle}${pair.verb}`,
                freq: pair.freq,
                isLearners: true,
              },
            ]}
          />
          {examples && (
            <div className={styles.examples}>
              <p className={`${base.eyebrow} ${styles.eyebrowMuted}`}>
                Examples of{" "}
                <span lang="ja">{pairText({ noun: pair.noun, ...best })}</span>
              </p>
              <ExampleList state={examples} />
            </div>
          )}
        </div>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={base.textButton}
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Hide details" : "Why?"}
        </button>
        {onIgnore && (
          <button type="button" className={base.textButton} onClick={onIgnore}>
            Ignore
          </button>
        )}
      </div>
    </section>
  );
}

function timesSeen(freq: number): string {
  return freq === 1 ? "once" : `${freq.toLocaleString()} times`;
}
