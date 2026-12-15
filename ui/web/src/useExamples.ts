import { ApiError, type CollocationApi, type PairKey } from "@collocate/shared";
import type { ExamplesState } from "@collocate/components";
import { useEffect, useState } from "react";

/** Examples a card shows of its strongest suggestion. */
const EXAMPLE_LIMIT = 3;

/**
 * Loads example sentences of a pair.
 *
 * @param api The collocation service.
 * @param pair The pair, or undefined to load nothing.
 * @returns The examples, or how loading them is going; undefined while there is no pair.
 */
export function useExamples(
  api: CollocationApi,
  pair: PairKey | undefined,
): ExamplesState | undefined {
  const [loaded, setLoaded] = useState<{
    key: string;
    state: ExamplesState;
  }>();
  const key = pair && `${pair.noun}|${pair.particle}|${pair.verb}`;
  const { noun, particle, verb } = pair ?? {};

  useEffect(() => {
    if (key === undefined) {
      return;
    }
    const controller = new AbortController();
    api
      .examples(
        { noun: noun!, particle: particle!, verb: verb! },
        { limit: EXAMPLE_LIMIT, signal: controller.signal },
      )
      .then(
        (examples) => setLoaded({ key, state: { status: "loaded", examples } }),
        (error: unknown) => {
          if (!controller.signal.aborted) {
            setLoaded({
              key,
              state: {
                status: "error",
                message:
                  error instanceof ApiError
                    ? error.message
                    : "Couldn't load examples.",
              },
            });
          }
        },
      );
    return () => controller.abort();
  }, [api, key, noun, particle, verb]);

  if (key === undefined) {
    return undefined;
  }
  return loaded?.key === key ? loaded.state : { status: "loading" };
}
