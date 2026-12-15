import type { Verdict } from "@collocate/shared";

/** A short label for each verdict. */
export const VERDICT_LABEL: Record<Verdict, string> = {
  flagged: "Rare pairing",
  unjudged: "Not enough data",
  seen: "Seen in the corpus",
};
