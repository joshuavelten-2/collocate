import type { Meta, StoryObj } from "@storybook/react-vite";

import { FrequencyBars } from "./FrequencyBars";

const meta = {
  title: "Components/FrequencyBars",
  component: FrequencyBars,
  decorators: [(Story) => <div style={{ maxWidth: 320 }}>{<Story />}</div>],
} satisfies Meta<typeof FrequencyBars>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Suggestions: Story = {
  args: {
    rows: [
      { label: "を覚える", freq: 812 },
      { label: "を習う", freq: 640 },
      { label: "を学ぶ", freq: 0, isLearners: true },
    ],
  },
};

export const OneSuggestion: Story = {
  args: {
    rows: [
      { label: "に会う", freq: 214 },
      { label: "を会う", freq: 0, isLearners: true },
    ],
  },
};

/** Counts in the thousands get separators; the bar scales to the largest. */
export const LargeCounts: Story = {
  args: {
    rows: [
      { label: "に当たる", freq: 12840 },
      { label: "で当たる", freq: 1310 },
      { label: "を当たる", freq: 4, isLearners: true },
    ],
  },
};
