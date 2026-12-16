import {
  MAX_TEXT_LENGTH,
  type CheckedPair,
  type CollocationApi,
} from "@collocate/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useLiveCheck } from "./useLiveCheck";

const swimming: CheckedPair = {
  start: 0,
  end: 5,
  noun: "泳ぎ",
  particle: "を",
  verb: "学ぶ",
  freq: 0,
  logdice: null,
  flagged: true,
  enoughData: true,
  suggestions: [{ particle: "を", verb: "覚える", freq: 812, logdice: 9.4 }],
};

function fakeApi(pairs: CheckedPair[] = [swimming]) {
  return {
    check: vi.fn<CollocationApi["check"]>(async () => pairs),
    examples: vi.fn<CollocationApi["examples"]>(async () => []),
    explain: vi.fn<CollocationApi["explain"]>(async () => ({
      text: "",
      examples: [],
    })),
    rank: vi.fn<CollocationApi["rank"]>(async () => ({
      suggestions: [],
      byMeaning: false,
    })),
  };
}

async function checked(
  api: CollocationApi,
  text = "泳ぎを学ぶ。",
  ms = 60_000,
) {
  const hook = renderHook(() => useLiveCheck(api, text, ms));
  await waitFor(() => {
    expect(hook.result.current.status).toEqual({ state: "checked" });
  });
  return hook;
}

describe("useLiveCheck", () => {
  it("checks the initial text straight away", async () => {
    const api = fakeApi();
    const { result } = await checked(api);

    expect(result.current.pairs).toEqual([swimming]);
    expect(api.check).toHaveBeenCalledOnce();
  });

  it("moves pairs with an edit before them, until the next check", async () => {
    const { result } = await checked(fakeApi());

    act(() => {
      result.current.setText("昔、泳ぎを学ぶ。");
    });

    expect(result.current.status).toEqual({ state: "checking" });
    expect(result.current.pairs[0]).toMatchObject({ start: 2, end: 7 });
  });

  it("drops a pair the edit touched", async () => {
    const { result } = await checked(fakeApi());

    act(() => {
      result.current.setText("泳ぎを覚える。");
    });

    expect(result.current.pairs).toEqual([]);
  });

  it("aborts a check the learner typed over", async () => {
    const api = fakeApi();
    const { result } = await checked(api, "泳ぎを学ぶ。", 0);
    const signals: AbortSignal[] = [];
    api.check.mockImplementation((_text, signal) => {
      if (signal) {
        signals.push(signal);
      }
      return new Promise(() => undefined);
    });

    act(() => {
      result.current.setText("泳ぎを学ぶ。あ");
    });
    await waitFor(() => {
      expect(signals).toHaveLength(1);
    });
    act(() => {
      result.current.setText("泳ぎを学ぶ。あい");
    });

    expect(signals[0]?.aborted).toBe(true);
  });

  it("puts a suggestion in place of a pair", async () => {
    const { result } = await checked(fakeApi());

    act(() => {
      result.current.apply(swimming, { particle: "を", verb: "覚える" });
    });

    expect(result.current.text).toBe("泳ぎを覚える。");
  });

  it("hides every occurrence of an ignored pair", async () => {
    const twice = [swimming, { ...swimming, start: 6, end: 11 }];
    const { result } = await checked(
      fakeApi(twice),
      "泳ぎを学ぶ。泳ぎを学ぶ。",
    );

    act(() => {
      result.current.ignore(swimming);
    });

    expect(result.current.pairs).toEqual([]);
  });

  it("refuses text over the service's limit without sending it", () => {
    const api = fakeApi();
    const { result } = renderHook(() =>
      useLiveCheck(api, "あ".repeat(MAX_TEXT_LENGTH + 1)),
    );

    expect(result.current.status.state).toBe("failed");
    expect(api.check).not.toHaveBeenCalled();
  });
});
