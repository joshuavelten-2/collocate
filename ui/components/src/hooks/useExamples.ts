import {
  ApiError,
  pairId,
  type CollocationApi,
  type PairId,
  type PairKey,
} from "@collocate/shared";
import { useEffect, useState } from "react";

import type { ExamplesState } from "../types";

/** Examples a card shows of its strongest suggestion. */
const EXAMPLE_LIMIT = 3;

/**
 * Loads example sentences of a pair, cancelling the request if the pair changes first.
 *
 * @param api The collocation service.
 * @param pair The pair, or undefined to load nothing.
 * @returns The examples, or how loading them is going; undefined while there is no pair.
 */
export function useExamples(
  api: CollocationApi,
  pair: PairKey | undefined,
): ExamplesState | undefined {
  const [loaded, setLoaded] = useState<{ id: PairId; state: ExamplesState }>();
  // Primitives, so a new object for the same pair doesn't refetch.
  const noun = pair?.noun;
  const particle = pair?.particle;
  const verb = pair?.verb;

  useEffect(() => {
    if (noun === undefined || particle === undefined || verb === undefined) {
      return;
    }
    const key = { noun, particle, verb };
    const id = pairId(key);
    const controller = new AbortController();
    api.examples(key, { limit: EXAMPLE_LIMIT, signal: controller.signal }).then(
      (examples) => {
        setLoaded({ id, state: { status: "loaded", examples } });
      },
      (error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setLoaded({
          id,
          state: {
            status: "error",
            message:
              error instanceof ApiError
                ? error.message
                : "Couldn't load examples.",
          },
        });
      },
    );
    return () => {
      controller.abort();
    };
  }, [api, noun, particle, verb]);

  if (pair === undefined) {
    return undefined;
  }
  return loaded?.id === pairId(pair) ? loaded.state : { status: "loading" };
}
