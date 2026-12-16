import {
  ApiError,
  pairId,
  type CollocationApi,
  type PairId,
  type PairKey,
  type Suggestion,
} from "@collocate/shared";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ExplanationState } from "../types";

/** What the hook returns: the explanation so far, and how to ask for it. */
interface ExplanationRequest {
  state: ExplanationState;
  request: () => void;
}

/**
 * Explains why natives write a suggestion instead of the learner's pair, only once asked
 * (each explanation is an LLM call). Starts over when the pair or suggestion changes, and
 * cancels a request still running.
 *
 * @param api The collocation service.
 * @param pair The learner's pair, or undefined while there is none.
 * @param suggestion The suggestion to explain; it keeps the pair's noun.
 * @returns The explanation's state, and `request` to ask for it.
 */
export function useExplanation(
  api: CollocationApi,
  pair: PairKey | undefined,
  suggestion: Pick<Suggestion, "particle" | "verb"> | undefined,
): ExplanationRequest {
  const id: PairId | undefined =
    pair && suggestion ? pairId({ noun: pair.noun, ...suggestion }) : undefined;
  const key = pair && id ? `${pairId(pair)}>${id}` : undefined;
  const [current, setCurrent] = useState<{
    key: string;
    state: ExplanationState;
  }>();
  const controller = useRef<AbortController>(undefined);

  useEffect(
    () => () => {
      controller.current?.abort();
    },
    [key],
  );

  const request = useCallback(() => {
    if (!pair || !suggestion || key === undefined) {
      return;
    }
    controller.current?.abort();
    const thisRequest = new AbortController();
    controller.current = thisRequest;
    setCurrent({ key, state: { status: "loading" } });
    api.explain(pair, suggestion, thisRequest.signal).then(
      (explanation) => {
        setCurrent({ key, state: { status: "loaded", explanation } });
      },
      (error: unknown) => {
        if (thisRequest.signal.aborted) {
          return;
        }
        setCurrent({
          key,
          state: {
            status: "error",
            message:
              error instanceof ApiError
                ? error.message
                : "Couldn't explain this suggestion.",
          },
        });
      },
    );
  }, [api, key, pair, suggestion]);

  return {
    state:
      current !== undefined && current.key === key
        ? current.state
        : { status: "idle" },
    request,
  };
}
