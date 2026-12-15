import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  loadedExamples,
  swimmingPair,
  swimmingSuggestions,
  unjudgedPair,
} from "../fixtures";
import { SuggestionCard } from "./SuggestionCard";

function renderCard(props: Partial<Parameters<typeof SuggestionCard>[0]> = {}) {
  const onApply = vi.fn();
  const onIgnore = vi.fn();
  render(
    <SuggestionCard
      original="泳ぎを学んだ"
      pair={swimmingPair}
      suggestions={swimmingSuggestions}
      examples={loadedExamples}
      onApply={onApply}
      onIgnore={onIgnore}
      {...props}
    />,
  );
  return { onApply, onIgnore, user: userEvent.setup() };
}

describe("SuggestionCard", () => {
  it("offers each suggestion, conjugated, as a button that applies it", async () => {
    const { onApply, user } = renderCard();

    await user.click(screen.getByRole("button", { name: "泳ぎを習った" }));

    expect(onApply).toHaveBeenCalledWith(swimmingSuggestions[1]);
  });

  it("falls back to the dictionary form when there is no conjugated replacement", () => {
    renderCard({
      suggestions: [{ particle: "を", verb: "覚える", freq: 812 }],
    });

    expect(screen.getByRole("button", { name: "泳ぎを覚える" })).toBeVisible();
  });

  it("shows the counts and examples only after Why?", async () => {
    const { user } = renderCard();
    expect(screen.queryByText("Examples of")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Why?" }));

    expect(
      screen.getByRole("button", { name: "Hide details" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("泳ぎを学ぶ")).toBeVisible();
    expect(screen.getByText(/isn't in the corpus/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Tatoeba #148845" })).toBeVisible();
  });

  it("ignores the pair", async () => {
    const { onIgnore, user } = renderCard();

    await user.click(screen.getByRole("button", { name: "Ignore" }));

    expect(onIgnore).toHaveBeenCalled();
  });

  it("says when the corpus can't judge the pair, with nothing to apply", () => {
    renderCard({
      original: "鍋奉行を務め",
      pair: unjudgedPair,
      suggestions: [],
    });

    expect(
      screen.getByRole("region", { name: "Not enough data" }),
    ).toHaveTextContent(
      "The corpus has too few sentences with 鍋奉行 to judge 鍋奉行を務め.",
    );
    expect(
      screen.queryByRole("button", { name: /鍋奉行/ }),
    ).not.toBeInTheDocument();
  });
});
