import { MAX_TEXT_LENGTH } from "@collocate/shared";
import type { FormEvent, KeyboardEvent } from "react";

import styles from "./TextInput.module.css";
import ui from "./ui.module.css";

const SAMPLE = "泳ぎを学ぶのは難しい。昨日、駅で妻を会った。";

/**
 * The text box the learner pastes into, with the button that checks it.
 *
 * @param props.text The text.
 * @param props.onChange Called with the new text.
 * @param props.onSubmit Checks the text.
 * @param props.checking Whether a check is running.
 */
export function TextInput({
  text,
  onChange,
  onSubmit,
  checking,
}: {
  text: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  checking: boolean;
}) {
  const canSubmit = text.trim() !== "" && !checking;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (canSubmit) {
      onSubmit();
    }
  }

  function submitOnCtrlEnter(event: KeyboardEvent) {
    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey) &&
      canSubmit
    ) {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={ui.label} htmlFor="text">
        Japanese text
      </label>
      <textarea
        id="text"
        className={styles.textarea}
        lang="ja"
        value={text}
        maxLength={MAX_TEXT_LENGTH}
        placeholder={SAMPLE}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={submitOnCtrlEnter}
        rows={6}
      />
      <div className={styles.actions}>
        <button
          type="submit"
          className={ui.primaryButton}
          disabled={!canSubmit}
        >
          {checking ? "Checking…" : "Check"}
        </button>
        <button
          type="button"
          className={ui.linkButton}
          onClick={() => onChange(SAMPLE)}
        >
          Try an example
        </button>
        <span className={`${ui.muted} ${styles.count}`}>
          {text.length.toLocaleString()} / {MAX_TEXT_LENGTH.toLocaleString()}
        </span>
      </div>
    </form>
  );
}
