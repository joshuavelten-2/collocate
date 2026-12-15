import {
  type CheckedPair,
  pickPair,
  segmentText,
  verdictOf,
} from "@collocate/shared";
import type { KeyboardEvent } from "react";

import { VERDICT_LABEL } from "../verdict";
import styles from "./CheckedText.module.css";
import ui from "./ui.module.css";

/**
 * The checked text with each pair marked by its verdict. Clicking a pair selects it.
 *
 * @param props.text The text that was checked.
 * @param props.pairs Its pairs.
 * @param props.selected Index of the selected pair, if any.
 * @param props.onSelect Called with the index of a clicked pair.
 * @param props.onEdit Goes back to editing the text.
 */
export function CheckedText({
  text,
  pairs,
  selected,
  onSelect,
  onEdit,
}: {
  text: string;
  pairs: CheckedPair[];
  selected: number | undefined;
  onSelect: (index: number) => void;
  onEdit: () => void;
}) {
  const segments = segmentText(text, pairs);

  return (
    <div className={styles.checked}>
      <div className={styles.header}>
        <span className={ui.label}>Japanese text</span>
        <button type="button" className={ui.secondaryButton} onClick={onEdit}>
          Edit text
        </button>
      </div>
      <p className={styles.text} lang="ja">
        {segments.map((segment) => {
          const index = pickPair(segment.spans, pairs);
          if (index === undefined) {
            return <span key={segment.start}>{segment.text}</span>;
          }
          const verdict = verdictOf(pairs[index]!);
          const inSelected =
            selected !== undefined && segment.spans.includes(selected);
          const select = () => onSelect(index);
          const selectOnKey = (event: KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              select();
            }
          };
          return (
            // A span, not a <button>, so that a long pair wraps across lines with the text.
            <span
              key={segment.start}
              role="button"
              tabIndex={0}
              className={`${styles.pair} ${styles[verdict]} ${inSelected ? styles.selected : ""}`}
              aria-pressed={selected === index}
              aria-label={`${segment.text}: ${VERDICT_LABEL[verdict]}`}
              onClick={select}
              onKeyDown={selectOnKey}
            >
              {segment.text}
            </span>
          );
        })}
      </p>
      <ul className={styles.legend} aria-label="Legend">
        <li>
          <span className={`${styles.swatch} ${styles.flagged}`}>あ</span>{" "}
          natives rarely write this
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.unjudged}`}>あ</span> not
          enough data to judge
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.seen}`}>あ</span> seen in
          the corpus
        </li>
      </ul>
    </div>
  );
}
