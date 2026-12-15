import {
  ApiError,
  type CheckedPair,
  type CollocationApi,
} from "@collocate/shared";
import { useState } from "react";

import styles from "./App.module.css";
import { CheckedText } from "./components/CheckedText";
import { PairList } from "./components/PairList";
import { PairPanel } from "./components/PairPanel";
import { TextInput } from "./components/TextInput";
import { ThemePicker } from "./components/ThemePicker";

type Check =
  | { state: "editing" }
  | { state: "checking" }
  | { state: "failed"; message: string }
  | { state: "checked"; text: string; pairs: CheckedPair[] };

/**
 * The checker: paste text, see its pairs highlighted, open one for suggestions and examples.
 *
 * @param props.api The collocation service.
 */
export function App({ api }: { api: CollocationApi }) {
  const [text, setText] = useState("");
  const [check, setCheck] = useState<Check>({ state: "editing" });
  const [selected, setSelected] = useState<number>();

  async function runCheck() {
    const submitted = text;
    setCheck({ state: "checking" });
    setSelected(undefined);
    try {
      const pairs = await api.check(submitted);
      setCheck({ state: "checked", text: submitted, pairs });
      const firstFlagged = pairs.findIndex((pair) => pair.flagged);
      setSelected(firstFlagged < 0 ? undefined : firstFlagged);
    } catch (e) {
      setCheck({
        state: "failed",
        message:
          e instanceof ApiError
            ? e.message
            : "Something went wrong. Try again.",
      });
    }
  }

  const checked = check.state === "checked" ? check : undefined;
  const selectedPair =
    selected === undefined ? undefined : checked?.pairs[selected];

  return (
    <>
      <header className={styles.band}>
        <div className={styles.bandInner}>
          <div className={styles.bandTop}>
            <h1 className={styles.title}>Collocate</h1>
            <ThemePicker />
          </div>
          <p className={styles.tagline}>
            Paste Japanese text. See which word pairings native writers actually
            use.
          </p>
        </div>
      </header>

      <main className={styles.layout}>
        <section className={styles.editor} aria-label="Your text">
          {checked ? (
            <CheckedText
              text={checked.text}
              pairs={checked.pairs}
              selected={selected}
              onSelect={setSelected}
              onEdit={() => setCheck({ state: "editing" })}
            />
          ) : (
            <TextInput
              text={text}
              onChange={setText}
              onSubmit={runCheck}
              checking={check.state === "checking"}
            />
          )}
          {check.state === "failed" && (
            <p className={styles.error} role="alert">
              {check.message}
            </p>
          )}
        </section>

        <aside className={styles.panel} aria-label="Pair details">
          {checked && selectedPair ? (
            <PairPanel
              key={selected}
              api={api}
              pair={selectedPair}
              onBack={() => setSelected(undefined)}
            />
          ) : checked ? (
            <PairList pairs={checked.pairs} onSelect={setSelected} />
          ) : (
            <Intro />
          )}
        </aside>
      </main>

      <footer className={styles.footer}>
        Counts and example sentences come from{" "}
        <a href="https://tatoeba.org/">Tatoeba</a>, licensed{" "}
        <a href="https://creativecommons.org/licenses/by/2.0/fr/">
          CC BY 2.0 FR
        </a>
        .
      </footer>
    </>
  );
}

function Intro() {
  return (
    <div className={styles.intro}>
      <h2 className={styles.heading}>How it works</h2>
      <p>
        Each noun + particle + verb in your text is looked up in a corpus of
        real Japanese sentences. Pairings that natives rarely use are
        highlighted, with what they use instead and example sentences.
      </p>
    </div>
  );
}
