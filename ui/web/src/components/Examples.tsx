import {
  ApiError,
  attribution,
  segmentText,
  type CollocationApi,
  type Example,
  type PairKey,
} from "@collocate/shared";
import { useEffect, useState } from "react";

import { pairText } from "../verdict";
import styles from "./Examples.module.css";
import ui from "./ui.module.css";

const LIMIT = 5;

type Loaded = { key: string } & ({ examples: Example[] } | { error: string });

/**
 * Real corpus sentences of a pair, with the pair highlighted and the source credited.
 *
 * @param props.api The collocation service.
 * @param props.pair The pair.
 */
export function Examples({
  api,
  pair,
}: {
  api: CollocationApi;
  pair: PairKey;
}) {
  const { noun, particle, verb } = pair;
  const key = pairText(pair);
  const [loaded, setLoaded] = useState<Loaded>();

  useEffect(() => {
    const controller = new AbortController();
    api
      .examples(
        { noun, particle, verb },
        { limit: LIMIT, signal: controller.signal },
      )
      .then(
        (examples) => setLoaded({ key, examples }),
        (e: unknown) => {
          if (!controller.signal.aborted) {
            const error =
              e instanceof ApiError ? e.message : "Couldn't load examples.";
            setLoaded({ key, error });
          }
        },
      );
    return () => controller.abort();
  }, [api, key, noun, particle, verb]);

  if (loaded?.key !== key) {
    return <p className={ui.muted}>Loading examples…</p>;
  }
  if ("error" in loaded) {
    return (
      <p className={styles.error} role="alert">
        {loaded.error}
      </p>
    );
  }
  if (loaded.examples.length === 0) {
    return (
      <p className={ui.muted}>No example sentences stored for this pair.</p>
    );
  }
  return (
    <ul className={styles.examples}>
      {loaded.examples.map((example) => (
        <li key={example.source} className={styles.example}>
          <p lang="ja" className={styles.sentence}>
            {segmentText(example.sentence, [example]).map((segment) =>
              segment.spans.length > 0 ? (
                <mark key={segment.start}>{segment.text}</mark>
              ) : (
                <span key={segment.start}>{segment.text}</span>
              ),
            )}
          </p>
          <Source source={example.source} />
        </li>
      ))}
    </ul>
  );
}

function Source({ source }: { source: string }) {
  const { label, url, license } = attribution(source);
  return (
    <p className={ui.muted}>
      {url ? <a href={url}>{label}</a> : label}
      {license && `, ${license}`}
    </p>
  );
}
