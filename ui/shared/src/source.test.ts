import { describe, expect, it } from "vitest";

import { attribution } from "./source";

describe("attribution", () => {
  it("links a Tatoeba sentence to its page and license", () => {
    expect(attribution("tatoeba:148845")).toEqual({
      label: "Tatoeba #148845",
      url: "https://tatoeba.org/en/sentences/show/148845",
      license: "CC BY 2.0 FR",
    });
  });

  it("labels an unknown source with the source itself", () => {
    expect(attribution("wikipedia:泳ぎ")).toEqual({ label: "wikipedia:泳ぎ" });
    expect(attribution("tatoeba:abc")).toEqual({ label: "tatoeba:abc" });
  });
});
