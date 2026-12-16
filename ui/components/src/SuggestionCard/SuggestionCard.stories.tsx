import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  loadedExamples,
  loadedExplanation,
  swimmingPair,
  swimmingSuggestions,
  unjudgedPair,
  wifePair,
  wifeSuggestions,
} from "../fixtures";
import { SuggestionCard } from "./SuggestionCard";

const meta = {
  title: "Components/SuggestionCard",
  component: SuggestionCard,
  args: {
    original: "泳ぎを学んだ",
    pair: swimmingPair,
    suggestions: swimmingSuggestions,
    examples: loadedExamples,
    onApply: () => {},
    onIgnore: () => {},
  },
} satisfies Meta<typeof SuggestionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A verb natives don't pair with the noun: two collocations to pick from. */
export const Flagged: Story = {};

/** "Why?" opened: counts behind the verdict, the learner's own pair last, and examples. */
export const Expanded: Story = { args: { defaultExpanded: true } };

/** The suggestions are being sorted for the learner's sentence. */
export const Sorting: Story = { args: { ordering: "sorting" } };

/** Sorted by an LLM for the learner's sentence. */
export const SortedByMeaning: Story = { args: { ordering: "byMeaning" } };

/** "Why?" opened, with the offer of an LLM explanation of the strongest suggestion. */
export const CanExplain: Story = {
  args: { defaultExpanded: true, onExplain: () => {} },
};

/** The explanation is being written. */
export const Explaining: Story = {
  args: {
    defaultExpanded: true,
    onExplain: () => {},
    explanation: { status: "loading" },
  },
};

/** The explanation, citing the examples it is based on by number. */
export const Explained: Story = {
  args: {
    defaultExpanded: true,
    onExplain: () => {},
    explanation: loadedExplanation,
  },
};

/** Explaining failed, e.g. no draft passed the grounding check; it can be retried. */
export const ExplainFailed: Story = {
  args: {
    defaultExpanded: true,
    onExplain: () => {},
    explanation: {
      status: "error",
      message:
        "Couldn't write an explanation that sticks to the corpus evidence.",
    },
  },
};

/** A particle error: same verb, different particle (妻を会った → 妻に会った). */
export const ParticleSwap: Story = {
  args: {
    original: "妻を会った",
    pair: wifePair,
    suggestions: wifeSuggestions,
    defaultExpanded: true,
  },
};

/** Live data today: the parser can't conjugate yet, so fixes show dictionary forms. */
export const NoConjugationYet: Story = {
  args: {
    suggestions: swimmingSuggestions.map(({ particle, verb, freq }) => ({
      particle,
      verb,
      freq,
    })),
  },
};

/** The pair has been seen a few times, just far less than the alternatives. */
export const RareButSeen: Story = {
  args: { pair: { ...swimmingPair, freq: 3 }, defaultExpanded: true },
};

export const ExamplesLoading: Story = {
  args: { defaultExpanded: true, examples: { status: "loading" } },
};

export const ExamplesFailed: Story = {
  args: {
    defaultExpanded: true,
    examples: {
      status: "error",
      message: "The collocation service is unavailable; try again shortly.",
    },
  },
};

export const NoExamples: Story = {
  args: { defaultExpanded: true, examples: { status: "loaded", examples: [] } },
};

/** Four fixes: the buttons wrap. */
export const ManySuggestions: Story = {
  args: {
    suggestions: [
      ...swimmingSuggestions,
      {
        particle: "を",
        verb: "身に付ける",
        freq: 120,
        replacement: "泳ぎを身に付けた",
      },
      {
        particle: "が",
        verb: "上達する",
        freq: 64,
        replacement: "泳ぎが上達した",
      },
    ],
  },
};

/** The corpus knows too little about the noun to judge the pair. */
export const NotEnoughData: Story = {
  args: { original: "鍋奉行を務め", pair: unjudgedPair, suggestions: [] },
};
