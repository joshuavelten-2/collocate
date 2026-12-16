import type {
  CheckedPair,
  Example,
  Explanation,
  Ranking,
  Suggestion,
} from "@collocate/shared";

/** A collocation offered in place of a flagged pair, as a card shows it. */
export type CardSuggestion = Pick<Suggestion, "particle" | "verb" | "freq"> & {
  /**
   * The text to put in place of the learner's, conjugated to match, e.g. 泳ぎを覚えた for
   * 泳ぎを学んだ. Missing until the parser can conjugate (milestone 9); the card then
   * shows the dictionary form.
   */
  replacement?: string;
};

/** The pair a card is about: its dictionary forms, count and verdict. */
export type CardPair = Pick<
  CheckedPair,
  "noun" | "particle" | "verb" | "freq" | "flagged" | "enoughData"
>;

/** Example sentences, as far as they have loaded. */
export type ExamplesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; examples: Example[] };

/** An explanation of a suggestion, written on request since each one costs an LLM call. */
export type ExplanationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; explanation: Explanation };

/**
 * A pair's suggestions being put in order for the learner's sentence. On failure the
 * corpus's order stands, so there is no error to show.
 */
export type RankingState =
  | { status: "sorting" }
  | { status: "ranked"; ranking: Ranking }
  | { status: "failed" };
