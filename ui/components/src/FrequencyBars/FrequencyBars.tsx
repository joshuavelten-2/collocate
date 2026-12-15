import styles from "./FrequencyBars.module.css";

/** One row: a label (e.g. を覚える) and how often natives write it. */
export interface FrequencyRow {
  label: string;
  freq: number;
  /** Marks the learner's own pair, shown muted. */
  isLearners?: boolean;
}

/**
 * How often natives write each option, as bars scaled to the most frequent.
 *
 * @param props.rows The options, in the order to show them.
 */
export function FrequencyBars({ rows }: { rows: readonly FrequencyRow[] }) {
  const max = Math.max(1, ...rows.map((row) => row.freq));
  return (
    <ul className={styles.bars}>
      {rows.map((row) => (
        <li
          key={row.label}
          className={row.isLearners ? styles.learners : undefined}
        >
          <span lang="ja" className={styles.label}>
            {row.label}
          </span>
          <span className={styles.track} aria-hidden="true">
            <span
              className={styles.fill}
              style={{ width: `${(row.freq / max) * 100}%` }}
            />
          </span>
          <span className={styles.count}>
            <span className={styles.visuallyHidden}>seen </span>
            {row.freq.toLocaleString()}
            <span className={styles.visuallyHidden}> times</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
