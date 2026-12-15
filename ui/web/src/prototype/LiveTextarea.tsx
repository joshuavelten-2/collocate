// PROTOTYPE: a plain <textarea> with a backdrop behind it that draws the underlines. The same
// trick works on any site's text box, which is why the extension can reuse it.
import { pickPair, segmentText } from "@collocate/shared";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import type { ProtoPair } from "./fakeApi";

export interface MarkRect {
  left: number;
  top: number;
  bottom: number;
  right: number;
}

/** Which mark a pair gets; empty for none (pairs the corpus has seen aren't marked). */
export function markClass(pair: ProtoPair): string {
  if (pair.flagged) return "lt-mark lt-flagged";
  if (!pair.enoughData) return "lt-mark lt-unjudged";
  return "";
}

export function LiveTextarea({
  value,
  onChange,
  pairs,
  active,
  onActivate,
  className = "",
  ariaLabel,
  children,
}: {
  value: string;
  onChange: (text: string) => void;
  pairs: ProtoPair[];
  active?: number;
  onActivate: (index: number | undefined, rect?: MarkRect) => void;
  className?: string;
  ariaLabel: string;
  children?: (rects: Map<number, MarkRect>) => ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Map<number, MarkRect>>(new Map());
  const marked = pairs.map((p) => markClass(p) !== "");

  useLayoutEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current!.getBoundingClientRect();
      const next = new Map<number, MarkRect>();
      backdropRef
        .current!.querySelectorAll<HTMLElement>("[data-pair]")
        .forEach((el) => {
          const index = Number(el.dataset.pair);
          for (const r of el.getClientRects()) {
            const rect = {
              left: r.left - wrap.left,
              right: r.right - wrap.left,
              top: r.top - wrap.top,
              bottom: r.bottom - wrap.top,
            };
            if (!next.has(index)) next.set(index, rect);
            else next.set(index, { ...next.get(index)!, right: rect.right });
          }
        });
      next.set(-1, { left: 0, top: 0, right: wrap.width, bottom: wrap.height });
      setRects(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapRef.current!);
    return () => observer.disconnect();
  }, [value, pairs]);

  function pickAtCaret(input: HTMLTextAreaElement) {
    if (input.selectionStart !== input.selectionEnd) return;
    const caret = input.selectionStart;
    const covering = pairs
      .map((_, i) => i)
      .filter(
        (i) => marked[i] && pairs[i]!.start <= caret && caret <= pairs[i]!.end,
      );
    const index = pickPair(covering, pairs);
    onActivate(index, index === undefined ? undefined : rects.get(index));
  }

  return (
    <div ref={wrapRef} className={`lt-wrap ${className}`}>
      <div ref={backdropRef} className="lt-backdrop" aria-hidden="true">
        {segmentText(value, pairs).map((segment) => {
          const index = pickPair(
            segment.spans.filter((i) => marked[i]),
            pairs,
          );
          if (index === undefined)
            return <span key={segment.start}>{segment.text}</span>;
          return (
            <span
              key={segment.start}
              data-pair={index}
              className={`${markClass(pairs[index]!)} ${active === index ? "is-active" : ""}`}
            >
              {segment.text}
            </span>
          );
        })}
        {"​"}
      </div>
      <textarea
        className="lt-input"
        lang="ja"
        aria-label={ariaLabel}
        spellCheck={false}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          onActivate(undefined);
        }}
        onClick={(e) => pickAtCaret(e.currentTarget)}
      />
      {children?.(rects)}
    </div>
  );
}
