import type { CheckedPair } from "@collocate/shared";

/**
 * How the UI shows a pair: flagged (natives use something else), unjudged (the corpus
 * can't say), or seen (the corpus has it and has no better alternative).
 */
export type Verdict = "flagged" | "unjudged" | "seen";

/**
 * @param pair A checked pair.
 * @returns How to show it.
 */
export function verdictOf(pair: CheckedPair): Verdict {
  if (pair.flagged) {
    return "flagged";
  }
  return pair.enoughData && pair.freq > 0 ? "seen" : "unjudged";
}

/** A short label for each verdict. */
export const VERDICT_LABEL: Record<Verdict, string> = {
  flagged: "Rare pairing",
  unjudged: "Not enough data",
  seen: "Seen in the corpus",
};

/**
 * @param pair A pair.
 * @returns The pair written out, e.g. `泳ぎを学ぶ`.
 */
export function pairText(pair: {
  noun: string;
  particle: string;
  verb: string;
}): string {
  return `${pair.noun}${pair.particle}${pair.verb}`;
}
