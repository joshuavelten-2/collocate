import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { diaryPairs, diaryText } from "../fixtures";
import { HighlightedTextarea } from "./HighlightedTextarea";

function marks(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>("[data-pair]")].map(
    (el) => [
      el.textContent,
      el.className.includes("flagged") ? "flagged" : "unjudged",
    ],
  );
}

describe("HighlightedTextarea", () => {
  it("underlines flagged and unjudged pairs only, the flagged one where pairs overlap", () => {
    const { container } = render(
      <HighlightedTextarea
        label="Text"
        value={diaryText}
        pairs={diaryPairs}
        onChange={() => {}}
      />,
    );

    expect(marks(container)).toEqual([
      ["泳ぎを学んだ", "flagged"],
      ["妻を会った", "flagged"],
      ["鍋奉行を務め", "unjudged"],
    ]);
  });

  it("reports edits", async () => {
    const onChange = vi.fn();
    render(
      <HighlightedTextarea
        label="Text"
        value=""
        pairs={[]}
        onChange={onChange}
      />,
    );

    await userEvent.type(screen.getByLabelText("Text"), "あ");

    expect(onChange).toHaveBeenCalledWith("あ");
  });

  it("opens the pair the caret is clicked into", async () => {
    const onPairClick = vi.fn();
    render(
      <HighlightedTextarea
        label="Text"
        value={diaryText}
        pairs={diaryPairs}
        onChange={() => {}}
        onPairClick={onPairClick}
      />,
    );
    const input = screen.getByLabelText<HTMLTextAreaElement>("Text");
    const inWife = diaryText.indexOf("会った");

    input.setSelectionRange(inWife, inWife);
    await userEvent.click(input);
    // jsdom doesn't move the caret on click; set it again and click without moving.
    input.setSelectionRange(inWife, inWife);
    input.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPairClick).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ left: expect.any(Number) }),
    );
  });
});
