import type { Span } from "./highlight";

/**
 * Moves spans to follow an edit, so underlines stay on their words while the learner
 * types, before the text is checked again. Spans before the edit keep their place, spans
 * after it shift by the change in length, and spans the edit touched are dropped: their
 * words changed, so their verdict is stale.
 *
 * @param spans Spans of the text before the edit.
 * @param before The text before the edit.
 * @param after The text after it.
 * @returns The spans that still apply, with offsets into `after`.
 */
export function shiftSpans<T extends Span>(
  spans: readonly T[],
  before: string,
  after: string,
): T[] {
  let prefix = 0;
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  ) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  const editEnd = before.length - suffix;
  const delta = after.length - before.length;
  return spans.flatMap((span) => {
    if (span.end <= prefix) {
      return [span];
    }
    if (span.start >= editEnd) {
      return [{ ...span, start: span.start + delta, end: span.end + delta }];
    }
    return [];
  });
}
