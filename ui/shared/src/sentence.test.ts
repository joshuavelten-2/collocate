import { describe, expect, it } from "vitest";

import { MAX_SENTENCE_LENGTH, sentenceAround } from "./sentence";

describe("sentenceAround", () => {
  const text = "今日は暑い。先生は子どもたちに泳ぎを学ぶ。明日は雨だ。";

  it("finds the sentence a pair is in, with its full stop", () => {
    const start = text.indexOf("泳ぎ");
    expect(sentenceAround(text, start, start + 5)).toBe(
      "先生は子どもたちに泳ぎを学ぶ。",
    );
  });

  it("takes the first and the last sentence up to the edges", () => {
    expect(sentenceAround(text, 0, 2)).toBe("今日は暑い。");
    const start = text.indexOf("雨");
    expect(sentenceAround(text, start, start + 1)).toBe("明日は雨だ。");
  });

  it("ends at a line break and copes with no punctuation", () => {
    expect(sentenceAround("一行目\n泳ぎを学ぶ\n三行目", 4, 9)).toBe(
      "泳ぎを学ぶ",
    );
  });

  it("cuts a very long sentence around the pair", () => {
    const long = "あ".repeat(300) + "泳ぎを学ぶ" + "い".repeat(300);
    const sentence = sentenceAround(long, 300, 305);
    expect(sentence).toHaveLength(MAX_SENTENCE_LENGTH);
    expect(sentence).toContain("泳ぎを学ぶ");
  });
});
