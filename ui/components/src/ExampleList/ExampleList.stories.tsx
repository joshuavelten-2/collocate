import type { Meta, StoryObj } from "@storybook/react-vite";

import { loadedExamples } from "../fixtures";
import { ExampleList } from "./ExampleList";

const meta = {
  title: "Components/ExampleList",
  component: ExampleList,
  decorators: [(Story) => <div style={{ maxWidth: 360 }}>{<Story />}</div>],
} satisfies Meta<typeof ExampleList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = { args: { state: loadedExamples } };
export const Loading: Story = { args: { state: { status: "loading" } } };
export const Failed: Story = {
  args: { state: { status: "error", message: "Couldn't load examples." } },
};
export const Empty: Story = {
  args: { state: { status: "loaded", examples: [] } },
};

/** A source the UI doesn't know how to link is shown as it is. */
export const UnknownSource: Story = {
  args: {
    state: {
      status: "loaded",
      examples: [
        {
          sentence: "泳ぎを覚えるのは楽しい。",
          source: "wikipedia:水泳",
          register: "written",
          start: 0,
          end: 5,
        },
      ],
    },
  },
};
