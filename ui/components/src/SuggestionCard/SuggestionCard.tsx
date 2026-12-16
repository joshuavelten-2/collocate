import { pairText } from "@collocate/shared";
import { useId, useState } from "react";

import base from "../base.module.css";
import { ExampleList } from "../ExampleList/ExampleList";
import { FrequencyBars } from "../FrequencyBars/FrequencyBars";
import type {
  CardPair,
  CardSuggestion,
  ExamplesState,
  ExplanationState,
} from "../types";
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
 * @param props.ordering How the suggestions are ordered: still being sorted for the
 *   learner's sentence, sorted by meaning, or in the corpus's order (no note).
 * @param props.explanation An LLM's explanation of the strongest suggestion, from the
 *   corpus evidence; shown on "Why?".
 * @param props.onExplain Asks for the explanation; without it the card offers none.
 * @param props.defaultExpanded Show the counts and examples from the start.
 * @param props.onApply Puts a suggestion in place of the pair.
 * @param props.onIgnore Hides this pair's card and underline.
 */
export function SuggestionCard({
  original,
  pair,
  suggestions,
  examples,
  ordering = "byCorpus",
  explanation,
  onExplain,
  defaultExpanded = false,
  onApply,
  onIgnore,
}: {
  original: string;
  pair: CardPair;
  suggestions: readonly CardSuggestion[];
  examples?: ExamplesState;
  ordering?: "sorting" | "byMeaning" | "byCorpus";
  explanation?: ExplanationState;
  onExplain?: () => void;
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
      {ordering === "sorting" && (
        <p className={styles.note} role="status">
          Sorting by what your sentence means…
        </p>
      )}
      {ordering === "byMeaning" && suggestions.length > 1 && (
        <p className={styles.note}>Best fit for your sentence first.</p>
      )}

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
          {onExplain && (
            <ExplanationPanel
              state={explanation ?? { status: "idle" }}
              onExplain={onExplain}
            />
          )}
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

/**
 * The explanation part of the card: a button to ask for it, then the explanation with
 * the example sentences it cites.
 */
function ExplanationPanel({
  state,
  onExplain,
}: {
  state: ExplanationState;
  onExplain: () => void;
}) {
  const label = (
    <p className={`${base.eyebrow} ${styles.eyebrowMuted}`}>Explanation</p>
  );
  switch (state.status) {
    case "idle":
      return (
        <div>
          <button type="button" className={base.textButton} onClick={onExplain}>
            Explain this suggestion
          </button>
        </div>
      );
    case "loading":
      return (
        <div className={styles.explanation}>
          {label}
          <p className={styles.note} role="status">
            Writing an explanation from the corpus examples…
          </p>
        </div>
      );
    case "error":
      return (
        <div className={styles.explanation}>
          {label}
          <p className={styles.error} role="alert">
            {state.message}
          </p>
          <div>
            <button
              type="button"
              className={base.textButton}
              onClick={onExplain}
            >
              Try again
            </button>
          </div>
        </div>
      );
    case "loaded": {
      const { text, examples } = state.explanation;
      return (
        <section className={styles.explanation} aria-label="Explanation">
          {label}
          <p className={styles.explanationText}>{text}</p>
          {examples.length > 0 && (
            <ExampleList
              state={{
                status: "loaded",
                examples: examples.map((cited) => cited.example),
              }}
              numbers={examples.map((cited) => cited.number)}
            />
          )}
          <p className={styles.note}>
            Written by AI from the corpus counts and the sentences cited.
          </p>
        </section>
      );
    }
  }
}

function timesSeen(freq: number): string {
  return freq === 1 ? "once" : `${freq.toLocaleString()} times`;
}
