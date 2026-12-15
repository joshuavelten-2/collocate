/** A range of text, in UTF-16 code units, end exclusive (ADR-0003). */
export interface Span {
  start: number;
  end: number;
}

/** A run of text covered by the same spans. */
export interface Segment extends Span {
  text: string;
  /** Indexes of the spans covering the whole segment, in input order; empty for plain text. */
  spans: number[];
}

/**
 * Cuts a text into segments at every span boundary, so that overlapping or nested spans
 * (a long-distance pair around a short one) can be highlighted without nesting elements.
 * Offsets are UTF-16 code units, the way JavaScript strings count, so `text.slice` cuts
 * at the right place even around characters outside the BMP (𠮷).
 *
 * @param text The text.
 * @param spans Ranges of the text; ranges outside it are clipped, empty ones ignored.
 * @returns Segments that together are the whole text, in order.
 */
export function segmentText(text: string, spans: readonly Span[]): Segment[] {
  const clip = (offset: number) => Math.min(Math.max(offset, 0), text.length);
  const cuts = new Set([0, text.length]);
  for (const span of spans) {
    cuts.add(clip(span.start));
    cuts.add(clip(span.end));
  }
  const sorted = [...cuts].sort((a, b) => a - b);
  const segments: Segment[] = [];
  let start = 0;
  for (const end of sorted.slice(1)) {
    const covering: number[] = [];
    spans.forEach((span, index) => {
      if (span.start <= start && span.end >= end) {
        covering.push(index);
      }
    });
    segments.push({
      start,
      end,
      text: text.slice(start, end),
      spans: covering,
    });
    start = end;
  }
  return segments;
}

/**
 * Picks the pair a click on a segment should open when several pairs cover it: a flagged
 * pair before an unflagged one, then the shortest, which is the one the learner is most
 * likely pointing at.
 *
 * @param indexes The pairs covering the segment, as `Segment.spans`.
 * @param pairs All the pairs.
 * @returns The index of the pair to open, or undefined if no pair covers the segment.
 */
export function pickPair(
  indexes: readonly number[],
  pairs: readonly (Span & { flagged: boolean })[],
): number | undefined {
  let best: { index: number; pair: Span & { flagged: boolean } } | undefined;
  for (const index of indexes) {
    const pair = pairs[index];
    if (pair && (best === undefined || ranksBefore(pair, best.pair))) {
      best = { index, pair };
    }
  }
  return best?.index;
}

function ranksBefore(
  a: Span & { flagged: boolean },
  b: Span & { flagged: boolean },
): boolean {
  if (a.flagged !== b.flagged) {
    return a.flagged;
  }
  return a.end - a.start < b.end - b.start;
}
