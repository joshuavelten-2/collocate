import { pairText, verdictOf } from "@collocate/shared";
import type { CheckedPair } from "@collocate/shared";

import { VERDICT_LABEL } from "../verdict";
import styles from "./PairList.module.css";
import ui from "./ui.module.css";

/**
 * Every pair found in the text, to open one.
 *
 * @param props.pairs The pairs.
 * @param props.onSelect Called with the index of the pair to open.
 */
export function PairList({
  pairs,
  onSelect,
}: {
  pairs: CheckedPair[];
  onSelect: (index: number) => void;
}) {
  if (pairs.length === 0) {
    return (
      <div className={styles.list}>
        <h2 className={ui.heading}>No pairs found</h2>
        <p>
          The text has no noun + particle + verb pairs to check, such as
          泳ぎを覚える or 妻に会う.
        </p>
      </div>
    );
  }
  const flagged = pairs.filter((pair) => pair.flagged).length;
  return (
    <div className={styles.list}>
      <h2 className={ui.heading}>
        {pairs.length} {pairs.length === 1 ? "pair" : "pairs"}, {flagged}{" "}
        flagged
      </h2>
      <ul className={styles.items}>
        {pairs.map((pair, index) => {
          const verdict = verdictOf(pair);
          return (
            <li key={`${pair.start}-${pair.end}-${index}`}>
              <button
                type="button"
                className={styles.item}
                onClick={() => onSelect(index)}
              >
                <span lang="ja" className={styles.pair}>
                  {pairText(pair)}
                </span>
                <span className={`${ui.chip} ${ui[`chip-${verdict}`]}`}>
                  {VERDICT_LABEL[verdict]}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
