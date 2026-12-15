import { shiftSpans } from "@collocate/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ComponentProps } from "react";

import { diaryPairs, diaryText } from "../fixtures";
import {
  HighlightedTextarea,
  type UnderlinedPair,
} from "./HighlightedTextarea";

/** Keeps the text editable in the story, with underlines following edits as in the app. */
function Editable(props: ComponentProps<typeof HighlightedTextarea>) {
  const [state, setState] = useState({
    text: props.value,
    pairs: props.pairs as UnderlinedPair[],
  });
  const [active, setActive] = useState<number>();
  return (
    <HighlightedTextarea
      {...props}
      value={state.text}
      pairs={state.pairs}
      activeIndex={active}
      onPairClick={(index) => setActive(index)}
      onChange={(text) => {
        setState((s) => ({ text, pairs: shiftSpans(s.pairs, s.text, text) }));
        setActive(undefined);
      }}
    />
  );
}

const meta = {
  title: "Components/HighlightedTextarea",
  component: HighlightedTextarea,
  render: (args) => <Editable {...args} />,
  decorators: [(Story) => <div style={{ maxWidth: 640 }}>{<Story />}</div>],
  args: {
    value: diaryText,
    pairs: diaryPairs,
    label: "Your text",
    onChange: () => {},
  },
} satisfies Meta<typeof HighlightedTextarea>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Flagged pairs underlined solid, the unjudged one dotted, seen pairs plain. 駅で妻を会った
 * (seen) overlaps 妻を会った (flagged): only the flagged one is marked. Type to see the
 * underlines follow; click one to make it active.
 */
export const Diary: Story = {};

/** The open card's pair gets a background. */
export const ActivePair: Story = {
  render: (args) => <HighlightedTextarea {...args} activeIndex={0} />,
};

/** 𠮷 is two UTF-16 units: the underline must still start exactly at 泳ぎ. */
export const CharacterOutsideTheBmp: Story = {
  args: {
    value: "𠮷野さんが泳ぎを学ぶ。",
    pairs: [{ start: 6, end: 11, flagged: true, enoughData: true, freq: 0 }],
  },
};

export const Empty: Story = {
  args: { value: "", pairs: [], placeholder: "日本語で書いてみましょう…" },
};

/** Long lines wrap; underlines wrap with the text. */
export const Wrapping: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 260 }}>{<Story />}</div>],
};
