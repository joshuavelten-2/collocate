import createClient, { type Client } from "openapi-fetch";

import type { components, paths } from "./schema";

/** One pair of the checked text, with the corpus's verdict on it. */
export type CheckedPair = components["schemas"]["CheckedPair"];

/** A collocation offered in place of a pair; it keeps the pair's noun. */
export type Suggestion = components["schemas"]["Suggestion"];

/** A real corpus sentence containing a pair. */
export type Example = components["schemas"]["Example"];

/** The corpus a count or an example comes from: written (Wikipedia) or conversational (Tatoeba). */
export type Register = Example["register"];

/**
 * Why natives write a suggestion instead of the learner's pair: written by an LLM from the
 * corpus counts and the example sentences it cites, which come with it.
 */
export type Explanation = components["schemas"]["Explanation"];

/** An example sentence an explanation cites, by its number in the text, e.g. [2]. */
export type NumberedExample = Explanation["examples"][number];

/**
 * A pair's suggestions in the order to show them: by how well each fits the learner's
 * sentence (an LLM's order of the corpus's suggestions), or the corpus's own order.
 */
export type Ranking = components["schemas"]["Ranking"];

/** A pair by its dictionary forms. */
export type PairKey = Pick<CheckedPair, "noun" | "particle" | "verb">;

/** The longest text the service checks, in UTF-16 code units. */
export const MAX_TEXT_LENGTH = 5000;

/** What the UI needs from the collocation service; a fake stands in for it in tests. */
export interface CollocationApi {
  check(text: string, signal?: AbortSignal): Promise<CheckedPair[]>;
  examples(
    pair: PairKey,
    options?: { register?: Register; limit?: number; signal?: AbortSignal },
  ): Promise<Example[]>;
  explain(
    pair: PairKey,
    suggestion: Pick<Suggestion, "particle" | "verb">,
    signal?: AbortSignal,
  ): Promise<Explanation>;
  rank(sentence: string, pair: PairKey, signal?: AbortSignal): Promise<Ranking>;
}

/** A failed request, with a message fit to show the learner. */
export class ApiError extends Error {
  /**
   * @param message What went wrong, for the learner.
   * @param status The HTTP status, or undefined if the service could not be reached.
   */
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The collocation service over HTTP, typed from its OpenAPI spec. */
export class HttpCollocationApi implements CollocationApi {
  private readonly client: Client<paths>;

  /**
   * @param baseUrl Where the service is, e.g. `https://example.com`; paths start with `/v1`.
   * @param fetchImpl Replaces the global fetch, for tests.
   */
  constructor(baseUrl: string, fetchImpl?: typeof fetch) {
    this.client = createClient<paths>({ baseUrl, fetch: fetchImpl });
  }

  async check(text: string, signal?: AbortSignal): Promise<CheckedPair[]> {
    const result = await send(() =>
      this.client.POST("/v1/check", { body: { text }, signal }),
    );
    return result.pairs;
  }

  async examples(
    pair: PairKey,
    options: { register?: Register; limit?: number; signal?: AbortSignal } = {},
  ): Promise<Example[]> {
    const { register, limit, signal } = options;
    const result = await send(() =>
      this.client.GET("/v1/examples", {
        params: { query: { ...pair, register, limit } },
        signal,
      }),
    );
    return result.examples;
  }

  async explain(
    pair: PairKey,
    suggestion: Pick<Suggestion, "particle" | "verb">,
    signal?: AbortSignal,
  ): Promise<Explanation> {
    const { noun, particle, verb } = pair;
    return send(() =>
      this.client.POST("/v1/explain", {
        body: {
          noun,
          particle,
          verb,
          suggestion: { particle: suggestion.particle, verb: suggestion.verb },
        },
        signal,
      }),
    );
  }

  async rank(
    sentence: string,
    pair: PairKey,
    signal?: AbortSignal,
  ): Promise<Ranking> {
    const { noun, particle, verb } = pair;
    return send(() =>
      this.client.POST("/v1/rank", {
        body: { sentence, noun, particle, verb },
        signal,
      }),
    );
  }
}

/** The shape of a ProblemDetail body, as far as the UI reads it. */
interface Problem {
  detail?: string;
}

/**
 * Sends a request and unwraps its body, turning every failure into an ApiError.
 *
 * @param request Sends the request.
 * @returns The response body.
 * @throws ApiError If the service can't be reached or answers with an error.
 * @throws DOMException If the request was aborted; callers ignore it.
 */
async function send<T>(
  request: () => Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result;
  try {
    result = await request();
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw e;
    }
    throw new ApiError(
      "Can't reach the collocation service. Check your connection and try again.",
    );
  }
  const { data, error, response } = result;
  if (data !== undefined) {
    return data;
  }
  const detail = isProblem(error) ? error.detail : undefined;
  throw new ApiError(
    detail ?? `The collocation service failed (HTTP ${response.status}).`,
    response.status,
  );
}

function isProblem(body: unknown): body is Problem {
  return (
    typeof body === "object" &&
    body !== null &&
    (!("detail" in body) || typeof body.detail === "string")
  );
}
