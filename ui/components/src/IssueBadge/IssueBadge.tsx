import styles from "./IssueBadge.module.css";

/**
 * The extension's corner badge on a text box: how many pairs are flagged, a tick when
 * none are, and a pulse while the text is being checked.
 *
 * @param props.count Flagged pairs in the text.
 * @param props.checking Whether a check is running.
 * @param props.onClick Opens the list of suggestions.
 */
export function IssueBadge({
  count,
  checking = false,
  onClick,
}: {
  count: number;
  checking?: boolean;
  onClick?: () => void;
}) {
  const label = checking
    ? "Checking your text"
    : count === 0
      ? "No suggestions"
      : `${count} ${count === 1 ? "suggestion" : "suggestions"}`;
  return (
    <button
      type="button"
      className={`${styles.badge} ${count > 0 ? styles.hasIssues : ""} ${checking ? styles.checking : ""}`}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {count === 0 ? "✓" : count > 99 ? "99+" : count}
    </button>
  );
}
