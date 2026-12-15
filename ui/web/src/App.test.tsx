import {
  ApiError,
  type CheckedPair,
  type CollocationApi,
  type Example,
  type PairKey,
} from "@collocate/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

const flagged: CheckedPair = {
  start: 0,
  end: 5,
  noun: "泳ぎ",
  particle: "を",
  verb: "学ぶ",
  freq: 0,
  logdice: null,
  flagged: true,
  enoughData: true,
  suggestions: [
    { particle: "を", verb: "覚える", freq: 812, logdice: 9.4 },
    { particle: "を", verb: "習う", freq: 640, logdice: 8.9 },
  ],
};

const seen: CheckedPair = {
  start: 11,
  end: 15,
  noun: "妻",
  particle: "に",
  verb: "会う",
  freq: 40,
  logdice: 8.1,
  flagged: false,
  enoughData: true,
  suggestions: [],
};

const TEXT = "泳ぎを学ぶのは難しい。妻に会った。";

function example(pair: PairKey, id: number): Example {
  const text = `${pair.noun}${pair.particle}${pair.verb}`;
  return {
    sentence: `昨日${text}。`,
    source: `tatoeba:${id}`,
    register: "conv",
    start: 2,
    end: 2 + text.length,
  };
}

function fakeApi(pairs: CheckedPair[] = [flagged, seen]) {
  return {
    check: vi.fn<CollocationApi["check"]>(async () => pairs),
    examples: vi.fn<CollocationApi["examples"]>(async (pair) => [
      example(pair, 1),
    ]),
  };
}

async function checkText(api: CollocationApi, text = TEXT) {
  const user = userEvent.setup();
  render(<App api={api} />);
  await user.type(screen.getByLabelText("Japanese text"), text);
  await user.click(screen.getByRole("button", { name: "Check" }));
  return user;
}

describe("App", () => {
  it("highlights the pairs and opens the first flagged one", async () => {
    const api = fakeApi();

    await checkText(api);

    expect(api.check).toHaveBeenCalledWith(TEXT);
    expect(
      screen.getByRole("button", { name: "泳ぎを学ぶ: Rare pairing" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "妻に会っ: Seen in the corpus" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "泳ぎを学ぶ" }),
    ).toBeVisible();
    expect(screen.getByText(/Not seen in the corpus/)).toBeVisible();
  });

  it("shows the suggestions and examples of the strongest one", async () => {
    const api = fakeApi();

    await checkText(api);

    const suggestions = screen.getByRole("region", { name: "Natives write" });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["泳ぎを覚える812 times", "泳ぎを習う640 times"]);
    expect(
      await screen.findByText("泳ぎを覚える", { selector: "mark" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Tatoeba #1" })).toHaveAttribute(
      "href",
      "https://tatoeba.org/en/sentences/show/1",
    );
  });

  it("shows the examples of a suggestion when it is chosen", async () => {
    const api = fakeApi();
    const user = await checkText(api);

    await user.click(screen.getByRole("button", { name: /泳ぎを習う/ }));

    expect(
      await screen.findByText("泳ぎを習う", { selector: "mark" }),
    ).toBeVisible();
    expect(api.examples).toHaveBeenLastCalledWith(
      { noun: "泳ぎ", particle: "を", verb: "習う" },
      expect.objectContaining({ limit: 5 }),
    );
  });

  it("lists every pair and opens the one clicked", async () => {
    const api = fakeApi();
    const user = await checkText(api);

    await user.click(screen.getByRole("button", { name: "← All pairs" }));
    expect(
      screen.getByRole("heading", { name: "2 pairs, 1 flagged" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /妻に会う/ }));

    expect(screen.getByText("Seen 40 times in the corpus.")).toBeVisible();
    expect(
      await screen.findByText("妻に会う", { selector: "mark" }),
    ).toBeVisible();
  });

  it("says when the text has no pairs", async () => {
    await checkText(fakeApi([]), "こんにちは");

    expect(
      screen.getByRole("heading", { name: "No pairs found" }),
    ).toBeVisible();
  });

  it("goes back to the text box with the text kept", async () => {
    const user = await checkText(fakeApi());

    await user.click(screen.getByRole("button", { name: "Edit text" }));

    expect(screen.getByLabelText("Japanese text")).toHaveValue(TEXT);
  });

  it("shows the service's error message", async () => {
    const api = fakeApi();
    api.check.mockRejectedValue(
      new ApiError(
        "The parser service is unavailable; try again shortly.",
        503,
      ),
    );

    await checkText(api);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The parser service is unavailable; try again shortly.",
    );
    expect(screen.getByLabelText("Japanese text")).toHaveValue(TEXT);
  });
});

describe("ThemePicker", () => {
  it("sets the page's theme and remembers it", async () => {
    const user = userEvent.setup();
    render(<App api={fakeApi()} />);

    await user.selectOptions(screen.getByLabelText("Theme"), "dark");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("collocate.theme")).toBe("dark");

    await user.selectOptions(screen.getByLabelText("Theme"), "system");

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem("collocate.theme")).toBeNull();
  });
});
