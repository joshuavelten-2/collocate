import type { CheckedPair, PairKey } from "./api";

/**
 * How a pair is shown: flagged (natives rarely write it), unjudged (the corpus can't
 * say), or seen (the corpus has it and has no better alternative). Only flagged and
 * unjudged pairs are underlined.
 */
export type Verdict = "flagged" | "unjudged" | "seen";

/**
 * @param pair A checked pair.
 * @returns How to show it.
 */
export function verdictOf(
  pair: Pick<CheckedPair, "flagged" | "enoughData" | "freq">,
): Verdict {
  if (pair.flagged) {
    return "flagged";
  }
  return pair.enoughData && pair.freq > 0 ? "seen" : "unjudged";
}

/**
 * @param pair A pair.
 * @returns The pair written out by dictionary form, e.g. `泳ぎを覚える`.
 */
export function pairText(pair: PairKey): string {
  return `${pair.noun}${pair.particle}${pair.verb}`;
}

/**
 * Identifies a pair by its dictionary forms, wherever it occurs. Branded so that any other
 * string, such as a pair's display text, can't be used in its place.
 */
export type PairId = string & { readonly __brand: "PairId" };

/**
 * @param pair A pair.
 * @returns Its id. Unlike `pairText`, the parts stay separate: 歌を + 歌う and 歌 + を歌う
 *     can't collide.
 */
export function pairId(pair: PairKey): PairId {
  return `${pair.noun}|${pair.particle}|${pair.verb}` as PairId;
}
