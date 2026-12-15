import { describe, expect, it } from "vitest";

import { pickPair, segmentText } from "./highlight";

describe("segmentText", () => {
  it("returns the whole text as one plain segment when there are no spans", () => {
    expect(segmentText("泳ぎを覚える", [])).toEqual([
      { start: 0, end: 6, text: "泳ぎを覚える", spans: [] },
    ]);
  });

  it("cuts plain text around a span", () => {
    const segments = segmentText("泳ぎを学ぶのは難しい", [
      { start: 0, end: 5 },
    ]);
    expect(segments.map((s) => [s.text, s.spans])).toEqual([
      ["泳ぎを学ぶ", [0]],
      ["のは難しい", []],
    ]);
  });

  it("counts offsets in UTF-16 code units around characters outside the BMP", () => {
    // 𠮷 is two UTF-16 code units, so the pair starts at 6, not 5.
    const text = "𠮷野さんが泳ぎを学ぶ";
    const segments = segmentText(text, [{ start: 6, end: 11 }]);
    expect(segments.map((s) => s.text)).toEqual(["𠮷野さんが", "泳ぎを学ぶ"]);
  });

  it("splits overlapping spans into segments covered by one or both", () => {
    // 泳ぎを子どもの頃に覚えた: 泳ぎ…覚え (0–11) around 頃に覚え (7–11).
    const segments = segmentText("泳ぎを子どもの頃に覚えた", [
      { start: 0, end: 11 },
      { start: 7, end: 11 },
    ]);
    expect(segments.map((s) => [s.text, s.spans])).toEqual([
      ["泳ぎを子どもの", [0]],
      ["頃に覚え", [0, 1]],
      ["た", []],
    ]);
  });

  it("clips spans to the text and drops empty ones", () => {
    const segments = segmentText("abc", [
      { start: -2, end: 1 },
      { start: 2, end: 2 },
      { start: 2, end: 9 },
    ]);
    expect(segments.map((s) => [s.text, s.spans])).toEqual([
      ["a", [0]],
      ["b", []],
      ["c", [2]],
    ]);
  });
});

describe("pickPair", () => {
  const long = { start: 0, end: 11, flagged: false };
  const short = { start: 7, end: 11, flagged: false };

  it("picks nothing for plain text", () => {
    expect(pickPair([], [long])).toBeUndefined();
  });

  it("prefers the shorter of two unflagged pairs", () => {
    expect(pickPair([0, 1], [long, short])).toBe(1);
  });

  it("prefers a flagged pair over a shorter unflagged one", () => {
    expect(pickPair([0, 1], [{ ...long, flagged: true }, short])).toBe(0);
  });
});
