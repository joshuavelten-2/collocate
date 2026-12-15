import type { Meta, StoryObj } from "@storybook/react-vite";

import { IssueBadge } from "./IssueBadge";

const meta = {
  title: "Components/IssueBadge",
  component: IssueBadge,
} satisfies Meta<typeof IssueBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Suggestions: Story = { args: { count: 3 } };
export const NoSuggestions: Story = { args: { count: 0 } };
export const Checking: Story = { args: { count: 3, checking: true } };
export const Overflow: Story = { args: { count: 120 } };
