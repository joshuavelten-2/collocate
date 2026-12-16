/** Characters that end a sentence. */
const SENTENCE_END = /[。！？!?\n]/u;

/** Longest sentence the service ranks suggestions for, in UTF-16 code units. */
export const MAX_SENTENCE_LENGTH = 200;

/**
 * The sentence a span of text is in, with its closing punctuation: what the service needs
 * to judge which suggestion fits. A sentence longer than {@link MAX_SENTENCE_LENGTH} is cut
 * to that length around the span.
 *
 * @param text The whole text.
 * @param start Start of the span, in UTF-16 code units.
 * @param end End of the span (exclusive).
 * @returns The sentence, trimmed.
 */
export function sentenceAround(
  text: string,
  start: number,
  end: number,
): string {
  let from = start;
  while (from > 0 && !SENTENCE_END.test(text.charAt(from - 1))) {
    from--;
  }
  let to = end;
  while (to < text.length && !SENTENCE_END.test(text.charAt(to))) {
    to++;
  }
  if (to < text.length && text.charAt(to) !== "\n") {
    to++;
  }
  if (to - from > MAX_SENTENCE_LENGTH) {
    const spare = Math.max(0, MAX_SENTENCE_LENGTH - (end - start));
    from = Math.max(from, start - Math.floor(spare / 2));
    to = Math.min(to, from + MAX_SENTENCE_LENGTH);
  }
  return text.slice(from, to).trim();
}
