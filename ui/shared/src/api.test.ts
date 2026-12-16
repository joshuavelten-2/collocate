import { describe, expect, it, vi } from "vitest";

import { ApiError, HttpCollocationApi } from "./api";

const BASE = "http://collocate.test";

function respond(status: number, body: unknown) {
  return vi.fn<typeof fetch>(async () =>
    Response.json(body, {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("HttpCollocationApi", () => {
  it("posts the text to /v1/check and returns the pairs", async () => {
    const pair = {
      start: 0,
      end: 5,
      noun: "泳ぎ",
      particle: "を",
      verb: "学ぶ",
      freq: 0,
      logdice: null,
      flagged: true,
      enoughData: true,
      suggestions: [],
    };
    const fakeFetch = respond(200, { pairs: [pair] });

    const pairs = await new HttpCollocationApi(BASE, fakeFetch).check(
      "泳ぎを学ぶ",
    );

    expect(pairs).toEqual([pair]);
    const request = fakeFetch.mock.calls[0]![0] as Request;
    expect(request.method).toBe("POST");
    expect(request.url).toBe(`${BASE}/v1/check`);
    expect(await request.json()).toEqual({ text: "泳ぎを学ぶ" });
  });

  it("posts the pair and the suggestion to /v1/explain", async () => {
    const explanation = {
      text: "Natives write 泳ぎを覚える [1].",
      examples: [],
    };
    const fakeFetch = respond(200, explanation);

    const result = await new HttpCollocationApi(BASE, fakeFetch).explain(
      { noun: "泳ぎ", particle: "を", verb: "学ぶ" },
      { particle: "を", verb: "覚える" },
    );

    expect(result).toEqual(explanation);
    const request = fakeFetch.mock.calls[0]![0] as Request;
    expect(request.method).toBe("POST");
    expect(request.url).toBe(`${BASE}/v1/explain`);
    expect(await request.json()).toEqual({
      noun: "泳ぎ",
      particle: "を",
      verb: "学ぶ",
      suggestion: { particle: "を", verb: "覚える" },
    });
  });

  it("posts the sentence and the pair to /v1/rank", async () => {
    const ranking = { suggestions: [], byMeaning: false };
    const fakeFetch = respond(200, ranking);

    const result = await new HttpCollocationApi(BASE, fakeFetch).rank(
      "先生は子どもたちに泳ぎを学ぶ。",
      { noun: "泳ぎ", particle: "を", verb: "学ぶ" },
    );

    expect(result).toEqual(ranking);
    const request = fakeFetch.mock.calls[0]![0] as Request;
    expect(request.url).toBe(`${BASE}/v1/rank`);
    expect(await request.json()).toEqual({
      sentence: "先生は子どもたちに泳ぎを学ぶ。",
      noun: "泳ぎ",
      particle: "を",
      verb: "学ぶ",
    });
  });

  it("asks /v1/examples for one pair", async () => {
    const fakeFetch = respond(200, { examples: [] });

    await new HttpCollocationApi(BASE, fakeFetch).examples(
      { noun: "泳ぎ", particle: "を", verb: "覚える" },
      { limit: 3 },
    );

    const url = new URL((fakeFetch.mock.calls[0]![0] as Request).url);
    expect(url.pathname).toBe("/v1/examples");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      noun: "泳ぎ",
      particle: "を",
      verb: "覚える",
      limit: "3",
    });
  });

  it("raises the service's problem detail as an ApiError", async () => {
    const fakeFetch = respond(503, {
      status: 503,
      detail: "The parser service is unavailable; try again shortly.",
    });

    const failure = new HttpCollocationApi(BASE, fakeFetch).check("泳ぎを学ぶ");

    await expect(failure).rejects.toEqual(
      new ApiError(
        "The parser service is unavailable; try again shortly.",
        503,
      ),
    );
  });

  it("raises an ApiError without a status when the service can't be reached", async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });

    const failure = new HttpCollocationApi(BASE, fakeFetch).check("泳ぎを学ぶ");

    await expect(failure).rejects.toMatchObject({
      name: "ApiError",
      status: undefined,
    });
  });

  it("lets an abort through so callers can ignore it", async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => {
      throw new DOMException("aborted", "AbortError");
    });

    const failure = new HttpCollocationApi(BASE, fakeFetch).check("泳ぎを学ぶ");

    await expect(failure).rejects.toMatchObject({ name: "AbortError" });
  });
});
