import type { Meta, StoryObj } from "@storybook/react-vite";

import { IssueRow } from "./IssueRow";

const meta = {
  title: "Components/IssueRow",
  component: IssueRow,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360, display: "grid", gap: 10 }}>{<Story />}</div>
    ),
  ],
  args: { onOpen: () => {} },
} satisfies Meta<typeof IssueRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VerbSwap: Story = {
  args: { original: "泳ぎを学んだ", suggestion: "泳ぎを覚えた" },
};
export const ParticleSwap: Story = {
  args: { original: "妻を会った", suggestion: "妻に会った" },
};
export const LongPair: Story = {
  args: {
    original: "子どもの頃に泳ぎを学んだ",
    suggestion: "子どもの頃に泳ぎを覚えた",
  },
};
