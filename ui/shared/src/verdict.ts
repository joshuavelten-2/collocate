import type { CheckedPair } from "./api";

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
export function pairText(pair: {
  noun: string;
  particle: string;
  verb: string;
}): string {
  return `${pair.noun}${pair.particle}${pair.verb}`;
}
