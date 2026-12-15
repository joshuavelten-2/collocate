// PROTOTYPE: checks the text as the learner types. Underlines follow edits at once (offsets
// shifted locally); the text is re-checked 500 ms after typing stops.
import type { CollocationApi } from "@collocate/shared";
import { useEffect, useRef, useState } from "react";

import type { ProtoPair, ProtoSuggestion } from "./fakeApi";

const DEBOUNCE_MS = 500;

export const pairKey = (p: { noun: string; particle: string; verb: string }) =>
  `${p.noun}${p.particle}${p.verb}`;

/** Keeps pairs before an edit, shifts pairs after it, drops pairs it touched. */
export function shiftPairs(
  pairs: ProtoPair[],
  before: string,
  after: string,
): ProtoPair[] {
  let prefix = 0;
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  ) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  const editEnd = before.length - suffix;
  const delta = after.length - before.length;
  return pairs.flatMap((p) => {
    if (p.end <= prefix) return [p];
    if (p.start >= editEnd)
      return [{ ...p, start: p.start + delta, end: p.end + delta }];
    return [];
  });
}

export function useLiveCheck(api: CollocationApi, initialText: string) {
  const [text, setTextState] = useState(initialText);
  const [pairs, setPairs] = useState<ProtoPair[]>([]);
  const [checking, setChecking] = useState(false);
  const [ignored, setIgnored] = useState<Set<string>>(new Set());
  const textRef = useRef(text);
  const firstRun = useRef(true);

  function setText(next: string) {
    setPairs((current) => shiftPairs(current, textRef.current, next));
    textRef.current = next;
    setTextState(next);
  }

  useEffect(() => {
    const delay = firstRun.current ? 0 : DEBOUNCE_MS;
    firstRun.current = false;
    const timer = setTimeout(() => {
      const sent = text;
      setChecking(true);
      api.check(sent).then(
        (result) => {
          if (textRef.current === sent) {
            setPairs(result as ProtoPair[]);
            setChecking(false);
          }
        },
        () => setChecking(false),
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [api, text]);

  const visible = pairs.filter((p) => !ignored.has(pairKey(p)));

  return {
    text,
    setText,
    pairs: visible,
    issues: visible.filter((p) => p.flagged),
    checking,
    ignore: (pair: ProtoPair) =>
      setIgnored((s) => new Set(s).add(pairKey(pair))),
    apply(pair: ProtoPair, suggestion: ProtoSuggestion) {
      const replacement =
        suggestion.surface ??
        `${pair.noun}${suggestion.particle}${suggestion.verb}`;
      const current = textRef.current;
      setText(
        current.slice(0, pair.start) + replacement + current.slice(pair.end),
      );
    },
  };
}

/** The text of a suggestion as it would read in place, e.g. 泳ぎを覚えた. */
export const suggestionText = (pair: ProtoPair, s: ProtoSuggestion) =>
  s.surface ?? `${pair.noun}${s.particle}${s.verb}`;
