import {
  ApiError,
  MAX_TEXT_LENGTH,
  type CheckedPair,
  type CollocationApi,
  type Example,
  type PairKey,
} from "@collocate/shared";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

const TEXT = "泳ぎを学ぶのは難しい。妻に会った。鍋奉行を務める。";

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

const unjudged: CheckedPair = {
  start: 17,
  end: 24,
  noun: "鍋奉行",
  particle: "を",
  verb: "務める",
  freq: 0,
  logdice: null,
  flagged: false,
  enoughData: false,
  suggestions: [],
};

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

/** A service that knows the pairs of TEXT, wherever they have moved to. */
function fakeApi(pairs: CheckedPair[] = [flagged, seen, unjudged]) {
  return {
    check: vi.fn<CollocationApi["check"]>(async (text) =>
      pairs.flatMap((pair) => {
        const surface = TEXT.slice(pair.start, pair.end);
        const start = text.indexOf(surface);
        return start < 0
          ? []
          : [{ ...pair, start, end: start + surface.length }];
      }),
    ),
    examples: vi.fn<CollocationApi["examples"]>(async (pair) => [
      example(pair, 1),
    ]),
    explain: vi.fn<CollocationApi["explain"]>(async (pair, suggestion) => {
      const cited = { noun: pair.noun, ...suggestion };
      return {
        text: "Natives write 泳ぎを覚える, as in [1].",
        examples: [
          { number: 1, ofLearnersPair: false, example: example(cited, 9) },
        ],
      };
    }),
    // Agrees with the corpus's order unless a test says otherwise.
    rank: vi.fn<CollocationApi["rank"]>(async (_sentence, pair) => {
      const found = pairs.find(
        (p) => p.noun === pair.noun && p.verb === pair.verb,
      );
      return { suggestions: found?.suggestions ?? [], byMeaning: true };
    }),
  };
}

function renderApp(api: CollocationApi, initialText = TEXT) {
  const user = userEvent.setup();
  render(<App api={api} initialText={initialText} debounceMs={0} />);
  return user;
}

const editor = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your text" });
const rail = () => screen.getByRole("complementary", { name: "Suggestions" });

describe("App", () => {
  it("checks the text and lists its flagged pairs", async () => {
    const api = fakeApi();
    renderApp(api);

    expect(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    ).toHaveTextContent("泳ぎを学ぶ泳ぎを覚える");
    expect(api.check).toHaveBeenCalledWith(TEXT, expect.any(AbortSignal));
    expect(rail()).toHaveTextContent("1 suggestion");
    expect(screen.getByRole("status")).toHaveTextContent("Up to date");
    // Seen and unjudged pairs aren't listed.
    expect(within(rail()).getAllByRole("button")).toHaveLength(1);
  });

  it("opens a card with the suggestions, their counts and examples", async () => {
    const api = fakeApi();
    const user = renderApp(api);

    await user.click(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    );

    const card = screen.getByRole("region", { name: "Suggestion" });
    expect(
      within(card).getByRole("button", { name: "泳ぎを覚える" }),
    ).toBeVisible();
    expect(
      within(card).getByRole("button", { name: "泳ぎを習う" }),
    ).toBeVisible();
    expect(card).toHaveTextContent("seen 812 times");
    expect(
      await within(card).findByText("泳ぎを覚える", { selector: "mark" }),
    ).toBeVisible();
    expect(api.examples).toHaveBeenCalledWith(
      { noun: "泳ぎ", particle: "を", verb: "覚える" },
      expect.objectContaining({ limit: 3 }),
    );
    expect(
      within(card).getByRole("link", { name: "Tatoeba #1" }),
    ).toHaveAttribute("href", "https://tatoeba.org/en/sentences/show/1");
  });

  it("sorts the suggestions for the sentence the pair is in", async () => {
    const api = fakeApi();
    api.rank.mockResolvedValue({
      suggestions: [...flagged.suggestions].reverse(),
      byMeaning: true,
    });
    const user = renderApp(api);

    await user.click(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    );

    const card = screen.getByRole("region", { name: "Suggestion" });
    expect(
      await within(card).findByText("Best fit for your sentence first."),
    ).toBeVisible();
    expect(
      within(card)
        .getAllByRole("button", { name: /^泳ぎを/ })
        .map((b) => b.textContent),
    ).toEqual(["泳ぎを習う", "泳ぎを覚える"]);
    expect(api.rank).toHaveBeenCalledWith(
      "泳ぎを学ぶのは難しい。",
      expect.objectContaining({ noun: "泳ぎ", particle: "を", verb: "学ぶ" }),
      expect.any(AbortSignal),
    );
    // Examples follow the new best suggestion.
    await waitFor(() => {
      expect(api.examples).toHaveBeenCalledWith(
        { noun: "泳ぎ", particle: "を", verb: "習う" },
        expect.objectContaining({ limit: 3 }),
      );
    });
  });

  it("explains the strongest suggestion only when asked", async () => {
    const api = fakeApi();
    const user = renderApp(api);
    await user.click(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    );
    const card = screen.getByRole("region", { name: "Suggestion" });
    expect(api.explain).not.toHaveBeenCalled();

    await user.click(
      within(card).getByRole("button", { name: "Explain this suggestion" }),
    );

    const explanation = await within(card).findByRole("region", {
      name: "Explanation",
    });
    expect(explanation).toHaveTextContent(
      "Natives write 泳ぎを覚える, as in [1].",
    );
    expect(
      within(explanation).getByRole("link", { name: "Tatoeba #9" }),
    ).toBeVisible();
    expect(api.explain).toHaveBeenCalledWith(
      expect.objectContaining({ noun: "泳ぎ", particle: "を", verb: "学ぶ" }),
      expect.objectContaining({ particle: "を", verb: "覚える" }),
      expect.any(AbortSignal),
    );
  });

  it("puts a suggestion in place of the pair and checks again", async () => {
    const api = fakeApi();
    const user = renderApp(api);
    await user.click(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    );

    await user.click(screen.getByRole("button", { name: "泳ぎを習う" }));

    expect(editor()).toHaveValue(
      "泳ぎを習うのは難しい。妻に会った。鍋奉行を務める。",
    );
    await waitFor(() => expect(rail()).toHaveTextContent("0 suggestions"));
    expect(api.check).toHaveBeenLastCalledWith(
      "泳ぎを習うのは難しい。妻に会った。鍋奉行を務める。",
      expect.any(AbortSignal),
    );
  });

  it("hides an ignored pair", async () => {
    const user = renderApp(fakeApi());
    await user.click(
      await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ }),
    );

    await user.click(screen.getByRole("button", { name: "Ignore" }));

    expect(rail()).toHaveTextContent("0 suggestions");
    expect(
      within(rail()).queryByRole("button", { name: /泳ぎを学ぶ/ }),
    ).not.toBeInTheDocument();
  });

  it("opens the card of the underline the caret is put in", async () => {
    renderApp(fakeApi());
    await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ });

    // An unjudged pair: its card shows only while open.
    editor().setSelectionRange(19, 19);
    fireEvent.click(editor());

    expect(
      screen.getByRole("region", { name: "Not enough data" }),
    ).toHaveTextContent("The corpus has too few sentences with 鍋奉行");
  });

  it("checks once typing pauses, not on every key", async () => {
    const api = fakeApi();
    const user = userEvent.setup();
    render(<App api={api} debounceMs={100} />);

    await user.type(editor(), "泳ぎを学ぶ");

    await waitFor(() =>
      expect(within(rail()).getByRole("button")).toHaveTextContent(
        "泳ぎを学ぶ",
      ),
    );
    expect(api.check).toHaveBeenCalledTimes(1);
    expect(api.check).toHaveBeenCalledWith(
      "泳ぎを学ぶ",
      expect.any(AbortSignal),
    );
  });

  it("keeps underlines on their words while the text is edited", async () => {
    const api = fakeApi();
    const user = userEvent.setup();
    const { container } = render(
      <App api={api} initialText={TEXT} debounceMs={60_000} />,
    );
    await within(rail()).findByRole("button", { name: /泳ぎを学ぶ/ });

    editor().focus();
    editor().setSelectionRange(0, 0);
    await user.keyboard("昔、");
    expect(editor()).toHaveValue(`昔、${TEXT}`);

    // No re-check yet: the underline and the row moved with the text.
    expect(api.check).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Checking…");
    expect(container.querySelector('[data-pair="0"]')).toHaveTextContent(
      /^泳ぎを学ぶ$/,
    );
    expect(
      within(rail()).getByRole("button", { name: /泳ぎを学ぶ/ }),
    ).toBeVisible();
  });

  it("explains itself while there is no text", () => {
    const api = fakeApi();
    renderApp(api, "");

    expect(rail()).toHaveTextContent("Each noun + particle + verb");
    expect(api.check).not.toHaveBeenCalled();
  });

  it("says when the text reads naturally", async () => {
    renderApp(fakeApi([seen]));

    expect(
      await screen.findByText("Everything reads naturally."),
    ).toBeVisible();
  });

  it("shows the service's error message", async () => {
    const api = fakeApi();
    api.check.mockRejectedValue(
      new ApiError(
        "The parser service is unavailable; try again shortly.",
        503,
      ),
    );
    renderApp(api);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The parser service is unavailable; try again shortly.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Not checked");
  });

  it("doesn't send text over the service's limit", () => {
    const api = fakeApi();
    renderApp(api, "あ".repeat(MAX_TEXT_LENGTH + 1));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The checker reads up to 5,000 characters",
    );
    expect(api.check).not.toHaveBeenCalled();
  });
});

describe("ThemePicker", () => {
  it("sets the page's theme and remembers it", async () => {
    const user = renderApp(fakeApi(), "");

    await user.selectOptions(screen.getByLabelText("Theme"), "dark");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("collocate.theme")).toBe("dark");

    await user.selectOptions(screen.getByLabelText("Theme"), "system");

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem("collocate.theme")).toBeNull();
  });
});
