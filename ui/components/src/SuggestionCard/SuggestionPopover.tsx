import { useEffect, useRef, type ReactNode } from "react";

import type { AnchorRect } from "../HighlightedTextarea/HighlightedTextarea";
import styles from "./SuggestionPopover.module.css";

/** Space between the underlined word and the card, in pixels. */
const GAP = 8;

/**
 * Floats a card just below an underlined word, inside the same positioned container as
 * the text box, kept within the container's width. Closes on Escape or a click outside.
 *
 * @param props.anchor Where the word is, relative to the container (from HighlightedTextarea).
 * @param props.containerWidth The container's width, to keep the card inside it.
 * @param props.width The card's width.
 * @param props.onClose Called on Escape or a click outside the card.
 * @param props.children The card.
 */
export function SuggestionPopover({
  anchor,
  containerWidth,
  width = 340,
  onClose,
  children,
}: {
  anchor: AnchorRect;
  containerWidth: number;
  width?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !event.composedPath().includes(ref.current)) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [onClose]);

  const left = Math.max(0, Math.min(anchor.left - 12, containerWidth - width));
  return (
    <div
      ref={ref}
      className={styles.popover}
      style={{ left, top: anchor.bottom + GAP, width }}
    >
      {children}
    </div>
  );
}
