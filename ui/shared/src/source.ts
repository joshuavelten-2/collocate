/** Where an example sentence comes from, for attribution. */
export interface Attribution {
  /** E.g. `Tatoeba #12345`. */
  label: string;
  /** The sentence's page at its source, if known. */
  url?: string;
  /** The license the sentence is used under, if known. */
  license?: string;
}

/**
 * Reads an example's source, as stored by the pipeline, e.g. `tatoeba:12345`.
 *
 * @param source The example's source.
 * @returns How to attribute it; the source itself as the label if its corpus is unknown.
 */
export function attribution(source: string): Attribution {
  const [corpus, id] = splitOnce(source, ":");
  if (corpus === "tatoeba" && id && /^\d+$/.test(id)) {
    return {
      label: `Tatoeba #${id}`,
      url: `https://tatoeba.org/en/sentences/show/${id}`,
      license: "CC BY 2.0 FR",
    };
  }
  return { label: source };
}

function splitOnce(
  text: string,
  separator: string,
): [string, string | undefined] {
  const at = text.indexOf(separator);
  return at < 0
    ? [text, undefined]
    : [text.slice(0, at), text.slice(at + separator.length)];
}
