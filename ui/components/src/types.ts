import type { Example } from "@collocate/shared";

/** A collocation offered in place of a flagged pair, as a card shows it. */
export interface CardSuggestion {
  particle: string;
  verb: string;
  /** Times natives write it in the corpus. */
  freq: number;
  /**
   * The text to put in place of the learner's, conjugated to match, e.g. 泳ぎを覚えた for
   * 泳ぎを学んだ. Missing until the parser can conjugate (milestone 9); the card then
   * shows the dictionary form.
   */
  replacement?: string;
}

/** The pair a card is about. */
export interface CardPair {
  noun: string;
  particle: string;
  verb: string;
  /** Times the learner's pair appears in the corpus. */
  freq: number;
  flagged: boolean;
  enoughData: boolean;
}

/** Example sentences, as far as they have loaded. */
export type ExamplesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; examples: Example[] };
