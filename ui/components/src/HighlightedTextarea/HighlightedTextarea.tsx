import {
  pickPair,
  segmentText,
  verdictOf,
  type CheckedPair,
} from "@collocate/shared";
import { useRef } from "react";

import styles from "./HighlightedTextarea.module.css";

/** The fields of a pair the underlines need. */
export type UnderlinedPair = Pick<
  CheckedPair,
  "start" | "end" | "flagged" | "enoughData" | "freq"
>;

/** Where an underlined pair is, relative to the component's top-left corner, in pixels. */
export interface AnchorRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * A text box that underlines pairs as the learner types: flagged pairs solid, pairs the
 * corpus can't judge dotted, pairs it has seen not at all. The textarea is a real one
 * (typing, selection, undo and IME all behave natively); the underlines are drawn by a
 * backdrop behind it that repeats the text invisibly with the same metrics.
 *
 * @param props.value The text.
 * @param props.onChange Called with the new text on every edit.
 * @param props.pairs The pairs to underline, with offsets into `value` (UTF-16 units).
 * @param props.activeIndex Index of the pair whose card is open; it gets a background.
 * @param props.onPairClick Called when the caret lands in an underlined pair by a click,
 *     with the pair's index and where its first line is, to anchor a card.
 * @param props.label The text box's accessible name.
 * @param props.placeholder Shown when empty.
 * @param props.className Extra class for the outer element, e.g. to set its size.
 */
export function HighlightedTextarea({
  value,
  onChange,
  pairs,
  activeIndex,
  onPairClick,
  label,
  placeholder,
  className,
}: {
  value: string;
  onChange: (text: string) => void;
  pairs: readonly UnderlinedPair[];
  activeIndex?: number;
  onPairClick?: (index: number, anchor: AnchorRect) => void;
  label: string;
  placeholder?: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const underlined = pairs.map((pair) => verdictOf(pair) !== "seen");

  function pairAtCaret(input: HTMLTextAreaElement) {
    if (!onPairClick || input.selectionStart !== input.selectionEnd) {
      return;
    }
    const caret = input.selectionStart;
    const covering = pairs.flatMap((pair, index) =>
      underlined[index] && pair.start <= caret && caret <= pair.end
        ? [index]
        : [],
    );
    const index = pickPair(covering, pairs);
    const anchor = index === undefined ? undefined : anchorOf(index);
    if (index !== undefined && anchor) {
      onPairClick(index, anchor);
    }
  }

  function anchorOf(index: number): AnchorRect | undefined {
    if (!wrapRef.current || !backdropRef.current) {
      return undefined;
    }
    const wrap = wrapRef.current.getBoundingClientRect();
    const mark = backdropRef.current.querySelector(`[data-pair="${index}"]`);
    const rect = mark?.getClientRects()[0] ?? wrap;
    return {
      left: rect.left - wrap.left,
      right: rect.right - wrap.left,
      top: rect.top - wrap.top,
      bottom: rect.bottom - wrap.top,
    };
  }

  return (
    <div ref={wrapRef} className={`${styles.wrap} ${className ?? ""}`}>
      <div ref={backdropRef} className={styles.backdrop} aria-hidden="true">
        {segmentText(value, pairs).map((segment) => {
          const index = pickPair(
            segment.spans.filter((i) => underlined[i]),
            pairs,
          );
          const pair = index === undefined ? undefined : pairs[index];
          if (index === undefined || !pair) {
            return <span key={segment.start}>{segment.text}</span>;
          }
          return (
            <span
              key={segment.start}
              data-pair={index}
              className={`${styles.mark} ${styles[verdictOf(pair)]} ${
                index === activeIndex ? styles.active : ""
              }`}
            >
              {segment.text}
            </span>
          );
        })}
        {/* Keeps a trailing newline's empty line as tall as the textarea's. */}
        {"​"}
      </div>
      <textarea
        className={styles.input}
        lang="ja"
        aria-label={label}
        placeholder={placeholder}
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => pairAtCaret(event.currentTarget)}
        onScroll={(event) => {
          if (backdropRef.current) {
            backdropRef.current.scrollTop = event.currentTarget.scrollTop;
          }
        }}
      />
    </div>
  );
}
