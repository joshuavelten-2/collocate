import { pairText, verdictOf } from "@collocate/shared";
import type { CheckedPair, CollocationApi, PairKey } from "@collocate/shared";
import { useState } from "react";

import { VERDICT_LABEL } from "../verdict";
import { Examples } from "./Examples";
import styles from "./PairPanel.module.css";
import ui from "./ui.module.css";

/**
 * One pair: the corpus's verdict, the collocations natives use instead, and examples of
 * the chosen one.
 *
 * @param props.api The collocation service.
 * @param props.pair The pair.
 * @param props.onBack Goes back to the list of pairs.
 */
export function PairPanel({
  api,
  pair,
  onBack,
}: {
  api: CollocationApi;
  pair: CheckedPair;
  onBack: () => void;
}) {
  const verdict = verdictOf(pair);
  const [firstSuggestion] = pair.suggestions;
  // A flagged pair shows examples of its strongest suggestion; any other pair, its own.
  const [shown, setShown] = useState<PairKey>(
    firstSuggestion ? { noun: pair.noun, ...firstSuggestion } : pair,
  );
  const maxFreq = Math.max(...pair.suggestions.map((s) => s.freq));

  return (
    <div className={styles.panel}>
      <button type="button" className={ui.linkButton} onClick={onBack}>
        ← All pairs
      </button>

      <div className={styles.title}>
        <h2 className={styles.pair} lang="ja">
          {pair.noun}
          <span className={styles.particle}>{pair.particle}</span>
          {pair.verb}
        </h2>
        <span className={`${ui.chip} ${ui[`chip-${verdict}`]}`}>
          {VERDICT_LABEL[verdict]}
        </span>
      </div>
      <p>{explanation(pair)}</p>

      {pair.suggestions.length > 0 && (
        <section className={styles.section} aria-labelledby="suggestions">
          <h3 id="suggestions" className={ui.label}>
            Natives write
          </h3>
          <ul className={styles.suggestions}>
            {pair.suggestions.map((suggestion) => {
              const key = { noun: pair.noun, ...suggestion };
              const isShown = pairText(key) === pairText(shown);
              return (
                <li key={pairText(key)}>
                  <button
                    type="button"
                    className={`${styles.suggestion} ${isShown ? styles.shown : ""}`}
                    aria-pressed={isShown}
                    onClick={() => setShown(key)}
                  >
                    <span lang="ja" className={styles.suggestionText}>
                      {pair.noun}
                      <strong>
                        {suggestion.particle}
                        {suggestion.verb}
                      </strong>
                    </span>
                    <span className={styles.bar} aria-hidden="true">
                      <span
                        className={styles.barFill}
                        style={{
                          width: `${(suggestion.freq / maxFreq) * 100}%`,
                        }}
                      />
                    </span>
                    <span className={ui.muted}>
                      {timesSeen(suggestion.freq)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={styles.section} aria-labelledby="examples">
        <h3 id="examples" className={ui.label}>
          Examples of <span lang="ja">{pairText(shown)}</span>
        </h3>
        <Examples api={api} pair={shown} />
      </section>
    </div>
  );
}

/**
 * @param pair A checked pair.
 * @returns What the verdict means for this pair, in a sentence.
 */
function explanation(pair: CheckedPair): string {
  if (pair.flagged) {
    const seen =
      pair.freq === 0
        ? "Not seen in the corpus"
        : `Seen only ${timesSeen(pair.freq)}`;
    return `${seen}. Natives pair ${pair.noun} with these more often:`;
  }
  if (!pair.enoughData) {
    return `The corpus has too few sentences with ${pair.noun} to judge this pair.`;
  }
  if (pair.freq === 0) {
    return `Not seen in the corpus, but it has no common alternative for ${pair.noun} either, so the pair isn't flagged.`;
  }
  return `Seen ${timesSeen(pair.freq)} in the corpus.`;
}

function timesSeen(freq: number): string {
  return freq === 1 ? "once" : `${freq.toLocaleString()} times`;
}
