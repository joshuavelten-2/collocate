import styles from "./IssueRow.module.css";

/**
 * A flagged pair as one line in the web app's list of suggestions: the learner's text
 * struck out and the strongest suggestion. Clicking it opens the pair's card.
 *
 * @param props.original The learner's text of the pair.
 * @param props.suggestion The strongest suggestion's text.
 * @param props.onOpen Opens the card.
 */
export function IssueRow({
  original,
  suggestion,
  onOpen,
}: {
  original: string;
  suggestion?: string;
  onOpen: () => void;
}) {
  return (
    <button type="button" className={styles.row} onClick={onOpen}>
      <span className={styles.dot} aria-hidden="true" />
      <del lang="ja" className={styles.original}>
        {original}
      </del>
      {suggestion && (
        <span lang="ja" className={styles.suggestion}>
          {suggestion}
        </span>
      )}
    </button>
  );
}
