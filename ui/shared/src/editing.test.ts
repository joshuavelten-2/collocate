import { describe, expect, it } from "vitest";

import { shiftSpans } from "./editing";

// 泳ぎを学ぶ (0–5) and 妻に会う (6–10) in 泳ぎを学ぶ。妻に会う.
const TEXT = "泳ぎを学ぶ。妻に会う";
const SPANS = [
  { start: 0, end: 5, id: "a" },
  { start: 6, end: 10, id: "b" },
];

describe("shiftSpans", () => {
  it("keeps every span when the text is unchanged", () => {
    expect(shiftSpans(SPANS, TEXT, TEXT)).toEqual(SPANS);
  });

  it("shifts spans after an insertion before them", () => {
    expect(shiftSpans(SPANS, TEXT, `昨日${TEXT}`)).toEqual([
      { start: 2, end: 7, id: "a" },
      { start: 8, end: 12, id: "b" },
    ]);
  });

  it("keeps spans before an edit at the end", () => {
    expect(shiftSpans(SPANS, TEXT, `${TEXT}。`)).toEqual(SPANS);
  });

  it("drops the span an edit falls inside, and shifts the ones after", () => {
    const after = "泳ぎを覚える。妻に会う";
    expect(shiftSpans(SPANS, TEXT, after)).toEqual([
      { start: 7, end: 11, id: "b" },
    ]);
  });

  it("counts characters outside the BMP as two UTF-16 units", () => {
    expect(shiftSpans(SPANS, TEXT, `𠮷${TEXT}`)).toEqual([
      { start: 2, end: 7, id: "a" },
      { start: 8, end: 12, id: "b" },
    ]);
  });

  it("drops everything when the whole text is replaced", () => {
    expect(shiftSpans(SPANS, TEXT, "こんにちは")).toEqual([]);
  });
});
