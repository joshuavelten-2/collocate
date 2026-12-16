import { attribution, segmentText } from "@collocate/shared";

import type { ExamplesState } from "../types";
import styles from "./ExampleList.module.css";

/**
 * Real corpus sentences of a pair, with the pair highlighted and the source credited.
 *
 * @param props.state The examples, or how loading them is going.
 * @param props.numbers Shown before each example, e.g. 2 as [2], when a text cites them.
 */
export function ExampleList({
  state,
  numbers,
}: {
  state: ExamplesState;
  numbers?: readonly number[];
}) {
  if (state.status === "loading") {
    return <p className={styles.note}>Loading examples…</p>;
  }
  if (state.status === "error") {
    return (
      <p className={styles.error} role="alert">
        {state.message}
      </p>
    );
  }
  if (state.examples.length === 0) {
    return <p className={styles.note}>No example sentences yet.</p>;
  }
  return (
    <ul className={styles.list}>
      {state.examples.map((example, index) => {
        const { label, url, license } = attribution(example.source);
        const number = numbers?.[index];
        return (
          <li key={example.source} className={styles.example}>
            <span lang="ja" className={styles.sentence}>
              {number !== undefined && (
                <span className={styles.number}>[{number}] </span>
              )}
              {segmentText(example.sentence, [example]).map((segment) =>
                segment.spans.length > 0 ? (
                  <mark key={segment.start}>{segment.text}</mark>
                ) : (
                  <span key={segment.start}>{segment.text}</span>
                ),
              )}
            </span>
            <span className={styles.source}>
              {url ? <a href={url}>{label}</a> : label}
              {license && `, ${license}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
