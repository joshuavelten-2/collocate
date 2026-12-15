import { describe, expect, it } from "vitest";

import { verdictOf } from "./verdict";

describe("verdictOf", () => {
  it("flags a flagged pair", () => {
    expect(verdictOf({ flagged: true, enoughData: true, freq: 0 })).toBe(
      "flagged",
    );
  });

  it("can't judge a pair whose noun the corpus barely knows", () => {
    expect(verdictOf({ flagged: false, enoughData: false, freq: 3 })).toBe(
      "unjudged",
    );
  });

  it("can't judge an unseen pair with no alternative to suggest", () => {
    expect(verdictOf({ flagged: false, enoughData: true, freq: 0 })).toBe(
      "unjudged",
    );
  });

  it("calls a pair the corpus has seen seen", () => {
    expect(verdictOf({ flagged: false, enoughData: true, freq: 12 })).toBe(
      "seen",
    );
  });
});
