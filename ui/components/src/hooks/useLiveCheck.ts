import {
  ApiError,
  MAX_TEXT_LENGTH,
  pairId,
  pairText,
  shiftSpans,
  type CheckedPair,
  type CollocationApi,
  type PairId,
  type Suggestion,
} from "@collocate/shared";
import { useEffect, useRef, useState } from "react";

/** How long typing must pause before the text is checked, in milliseconds. */
export const DEBOUNCE_MS = 500;

/** Where checking the current text stands. */
export type CheckStatus =
  | { state: "empty" }
  | { state: "checking" }
  | { state: "checked" }
  | { state: "failed"; message: string };

/** The text being written and what the service says about it, kept in step as it changes. */
export interface LiveCheck {
  text: string;
  /** Replaces the text, as typed. */
  setText: (next: string) => void;
  /** The text's pairs, minus ignored ones, with offsets into `text`. */
  pairs: CheckedPair[];
  status: CheckStatus;
  /** Hides a pair, and every other occurrence of it, until the page is reloaded. */
  ignore: (pair: CheckedPair) => void;
  /** Puts a suggestion in place of a pair. */
  apply: (
    pair: CheckedPair,
    suggestion: Pick<Suggestion, "particle" | "verb">,
  ) => void;
}

/**
 * Checks the text as the learner writes. Underlines follow every edit at once (their
 * offsets are shifted locally, and pairs the edit touched are dropped); the text is
 * re-checked once typing pauses, and a check still running is cancelled when it does.
 *
 * @param api The collocation service.
 * @param initialText The text to start with; it is checked straight away.
 * @param debounceMs How long typing must pause before a check.
 * @returns The text, its pairs and the actions on them.
 */
export function useLiveCheck(
  api: CollocationApi,
  initialText = "",
  debounceMs = DEBOUNCE_MS,
): LiveCheck {
  const [text, setTextState] = useState(initialText);
  const [pairs, setPairs] = useState<CheckedPair[]>([]);
  // The text the service last answered for, and its error if it failed.
  const [answered, setAnswered] = useState<{ text: string; error?: string }>({
    text: "",
  });
  const [ignored, setIgnored] = useState<ReadonlySet<PairId>>(new Set());
  const textRef = useRef(text);
  const initialRef = useRef(initialText);

  function setText(next: string) {
    // Read now: the updater runs later, after textRef already holds `next`.
    const before = textRef.current;
    setPairs((current) => shiftSpans(current, before, next));
    textRef.current = next;
    setTextState(next);
  }

  const tooLong = text.length > MAX_TEXT_LENGTH;
  const blank = text.trim() === "";

  useEffect(() => {
    if (blank || tooLong) {
      return;
    }
    const controller = new AbortController();
    const delay = text === initialRef.current ? 0 : debounceMs;
    const timer = setTimeout(() => {
      api.check(text, controller.signal).then(
        (result) => {
          setPairs(result);
          setAnswered({ text });
        },
        (error: unknown) => {
          if (controller.signal.aborted) {
            return;
          }
          setAnswered({
            text,
            error:
              error instanceof ApiError
                ? error.message
                : "Something went wrong. Try again.",
          });
        },
      );
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, text, blank, tooLong, debounceMs]);

  let status: CheckStatus;
  if (blank) {
    status = { state: "empty" };
  } else if (tooLong) {
    status = {
      state: "failed",
      message: `The checker reads up to ${MAX_TEXT_LENGTH.toLocaleString()} characters; this text has ${text.length.toLocaleString()}.`,
    };
  } else if (answered.text !== text) {
    status = { state: "checking" };
  } else if (answered.error !== undefined) {
    status = { state: "failed", message: answered.error };
  } else {
    status = { state: "checked" };
  }

  return {
    text,
    setText,
    pairs: blank ? [] : pairs.filter((pair) => !ignored.has(pairId(pair))),
    status,
    ignore: (pair) => setIgnored((keys) => new Set(keys).add(pairId(pair))),
    apply(pair, suggestion) {
      const current = textRef.current;
      setText(
        current.slice(0, pair.start) +
          pairText({ noun: pair.noun, ...suggestion }) +
          current.slice(pair.end),
      );
    },
  };
}
