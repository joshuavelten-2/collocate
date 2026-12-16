import { pairId, type CollocationApi, type PairKey } from "@collocate/shared";
import { useEffect, useState } from "react";

import type { RankingState } from "../types";

/**
 * Puts a pair's suggestions in order for the sentence it was written in, cancelling the
 * request if the sentence or pair changes first.
 *
 * @param api The collocation service.
 * @param sentence The learner's sentence, or undefined to rank nothing.
 * @param pair The pair, or undefined to rank nothing.
 * @returns How ranking is going; undefined while there is nothing to rank.
 */
export function useRanking(
  api: CollocationApi,
  sentence: string | undefined,
  pair: PairKey | undefined,
): RankingState | undefined {
  const [loaded, setLoaded] = useState<{ key: string; state: RankingState }>();
  // Primitives, so a new object for the same pair doesn't refetch.
  const noun = pair?.noun;
  const particle = pair?.particle;
  const verb = pair?.verb;
  const key =
    sentence !== undefined && pair !== undefined
      ? `${sentence}|${pairId(pair)}`
      : undefined;

  useEffect(() => {
    if (
      key === undefined ||
      sentence === undefined ||
      noun === undefined ||
      particle === undefined ||
      verb === undefined
    ) {
      return;
    }
    const controller = new AbortController();
    api.rank(sentence, { noun, particle, verb }, controller.signal).then(
      (ranking) => {
        setLoaded({ key, state: { status: "ranked", ranking } });
      },
      () => {
        if (!controller.signal.aborted) {
          setLoaded({ key, state: { status: "failed" } });
        }
      },
    );
    return () => {
      controller.abort();
    };
  }, [api, key, sentence, noun, particle, verb]);

  if (key === undefined) {
    return undefined;
  }
  return loaded?.key === key ? loaded.state : { status: "sorting" };
}
