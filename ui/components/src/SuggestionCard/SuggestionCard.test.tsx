import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  loadedExamples,
  loadedExplanation,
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

  it("says when the suggestions are sorted for the sentence", () => {
    renderCard({ ordering: "byMeaning" });

    expect(screen.getByText("Best fit for your sentence first.")).toBeVisible();
  });

  it("says nothing about order in the corpus's order", () => {
    renderCard();

    expect(screen.queryByText(/your sentence/)).not.toBeInTheDocument();
  });

  it("asks for an explanation from the details", async () => {
    const onExplain = vi.fn();
    const { user } = renderCard({ defaultExpanded: true, onExplain });

    await user.click(
      screen.getByRole("button", { name: "Explain this suggestion" }),
    );

    expect(onExplain).toHaveBeenCalled();
  });

  it("offers no explanation without onExplain", () => {
    renderCard({ defaultExpanded: true });

    expect(
      screen.queryByRole("button", { name: "Explain this suggestion" }),
    ).not.toBeInTheDocument();
  });

  it("shows the explanation with the examples it cites, numbered", () => {
    renderCard({
      defaultExpanded: true,
      onExplain: vi.fn(),
      explanation: loadedExplanation,
    });

    const explanation = screen.getByRole("region", { name: "Explanation" });
    expect(explanation).toHaveTextContent("In [1] and [2]");
    expect(explanation).toHaveTextContent(
      "[1] 若いときに泳ぎを覚えておくべきだったのに。",
    );
    expect(explanation).toHaveTextContent("Written by AI");
  });

  it("offers to try again when explaining fails", async () => {
    const onExplain = vi.fn();
    const { user } = renderCard({
      defaultExpanded: true,
      onExplain,
      explanation: {
        status: "error",
        message: "Explanations are unavailable.",
      },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Explanations are unavailable.",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onExplain).toHaveBeenCalled();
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
