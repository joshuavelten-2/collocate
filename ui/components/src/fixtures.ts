// Sample data for stories and tests: the learner errors from the plan's test set.
import type { Example } from "@collocate/shared";

import type {
  CardPair,
  CardSuggestion,
  ExamplesState,
  ExplanationState,
} from "./types";

export const swimmingPair: CardPair = {
  noun: "泳ぎ",
  particle: "を",
  verb: "学ぶ",
  freq: 0,
  flagged: true,
  enoughData: true,
};

export const swimmingSuggestions: CardSuggestion[] = [
  { particle: "を", verb: "覚える", freq: 812, replacement: "泳ぎを覚えた" },
  { particle: "を", verb: "習う", freq: 640, replacement: "泳ぎを習った" },
];

export const swimmingExamples: Example[] = [
  {
    sentence: "若いときに泳ぎを覚えておくべきだったのに。",
    source: "tatoeba:148845",
    register: "conv",
    start: 5,
    end: 10,
  },
  {
    sentence: "泳ぎを覚えたいです。",
    source: "tatoeba:2434603",
    register: "conv",
    start: 0,
    end: 5,
  },
];

export const loadedExamples: ExamplesState = {
  status: "loaded",
  examples: swimmingExamples,
};

export const loadedExplanation: ExplanationState = {
  status: "loaded",
  explanation: {
    text:
      "Natives pair 泳ぎ with 覚える: 泳ぎを覚える is in the corpus 812 times, while " +
      "泳ぎを学ぶ is not in it at all. In [1] and [2] the speaker is picking up the " +
      "skill of swimming, which is what the learner means.",
    examples: swimmingExamples.map((example, index) => ({
      number: index + 1,
      ofLearnersPair: false,
      example,
    })),
  },
};

export const wifePair: CardPair = {
  noun: "妻",
  particle: "を",
  verb: "会う",
  freq: 0,
  flagged: true,
  enoughData: true,
};

export const wifeSuggestions: CardSuggestion[] = [
  { particle: "に", verb: "会う", freq: 214, replacement: "妻に会った" },
];

export const unjudgedPair: CardPair = {
  noun: "鍋奉行",
  particle: "を",
  verb: "務める",
  freq: 0,
  flagged: false,
  enoughData: false,
};

/** A diary entry with two flagged pairs, a seen one, an unjudged one, and an overlap. */
export const diaryText =
  "子どもの頃に泳ぎを学んだので、今でも海が好きです。昨日、駅で妻を会った。週末は友達とピアノを弾いた。父はいつも鍋奉行を務める。";

const at = (surface: string) => {
  const start = diaryText.indexOf(surface);
  return { start, end: start + surface.length };
};

export const diaryPairs = [
  { ...at("泳ぎを学んだ"), flagged: true, enoughData: true, freq: 0 },
  { ...at("駅で妻を会った"), flagged: false, enoughData: true, freq: 31 },
  { ...at("妻を会った"), flagged: true, enoughData: true, freq: 0 },
  { ...at("ピアノを弾いた"), flagged: false, enoughData: true, freq: 95 },
  { ...at("鍋奉行を務め"), flagged: false, enoughData: false, freq: 0 },
];
