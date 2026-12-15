import { shiftSpans } from "@collocate/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, useRef, useState } from "react";

import {
  diaryPairs,
  diaryText,
  loadedExamples,
  swimmingPair,
  swimmingSuggestions,
  wifePair,
  wifeSuggestions,
} from "../fixtures";
import {
  HighlightedTextarea,
  type AnchorRect,
} from "../HighlightedTextarea/HighlightedTextarea";
import { IssueBadge } from "../IssueBadge/IssueBadge";
import { SuggestionCard } from "../SuggestionCard/SuggestionCard";
import { SuggestionPopover } from "../SuggestionCard/SuggestionPopover";

// Cards for the fixture's flagged pairs, by index in diaryPairs.
const CARDS = {
  0: { pair: swimmingPair, suggestions: swimmingSuggestions },
  2: { pair: wifePair, suggestions: wifeSuggestions },
} as const;

/**
 * The extension's design (prototype variant B): underlines in someone's text box, the
 * card under the clicked word, the badge in the corner. Static data; Apply replaces text.
 */
function InATextBox({ startOpen }: { startOpen: boolean }) {
  const [text, setText] = useState(diaryText);
  const [pairs, setPairs] = useState(diaryPairs);
  const [open, setOpen] = useState<{ index: number; anchor: AnchorRect }>();
  const [width, setWidth] = useState(600);
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current!;
    setWidth(box.clientWidth);
    if (startOpen) {
      const mark = box
        .querySelector('[data-pair="0"]')!
        .getBoundingClientRect();
      const origin = box
        .querySelector("textarea")!
        .parentElement!.getBoundingClientRect();
      setOpen({
        index: 0,
        anchor: {
          left: mark.left - origin.left,
          right: mark.right - origin.left,
          top: mark.top - origin.top,
          bottom: mark.bottom - origin.top,
        },
      });
    }
  }, [startOpen]);

  const edit = (next: string) => {
    setPairs((current) => shiftSpans(current, text, next));
    setText(next);
  };
  const card = open && CARDS[open.index as keyof typeof CARDS];
  const flagged = pairs.filter((p) => p.flagged).length;

  return (
    <div
      style={{
        maxWidth: 640,
        padding: 16,
        background: "#fff",
        border: "1px solid #c8cdd6",
        borderRadius: 4,
        fontFamily: "system-ui",
      }}
    >
      <p style={{ margin: "0 0 8px", color: "#555", fontSize: 14 }}>
        Someone else's site: a message form
      </p>
      <div
        ref={boxRef}
        style={{
          position: "relative",
          border: "1px solid #c8cdd6",
          borderRadius: 4,
          padding: "10px 12px 44px",
          color: "#222",
        }}
      >
        <HighlightedTextarea
          label="Message"
          value={text}
          onChange={(next) => {
            edit(next);
            setOpen(undefined);
          }}
          pairs={pairs}
          activeIndex={open?.index}
          onPairClick={(index, anchor) => setOpen({ index, anchor })}
        />
        {open && (
          <SuggestionPopover
            anchor={{
              ...open.anchor,
              left: open.anchor.left + 12,
              bottom: open.anchor.bottom + 10,
            }}
            containerWidth={width}
            onClose={() => setOpen(undefined)}
          >
            <SuggestionCard
              original={text.slice(
                pairs[open.index]!.start,
                pairs[open.index]!.end,
              )}
              pair={
                card
                  ? card.pair
                  : {
                      noun: "鍋奉行",
                      particle: "を",
                      verb: "務める",
                      freq: 0,
                      flagged: false,
                      enoughData: false,
                    }
              }
              suggestions={card ? card.suggestions : []}
              examples={loadedExamples}
              onApply={(s) => {
                const p = pairs[open.index]!;
                edit(
                  text.slice(0, p.start) +
                    (s.replacement ?? "") +
                    text.slice(p.end),
                );
                setOpen(undefined);
              }}
              onIgnore={() => setOpen(undefined)}
            />
          </SuggestionPopover>
        )}
        <div style={{ position: "absolute", right: 10, bottom: 10 }}>
          <IssueBadge count={flagged} />
        </div>
      </div>
    </div>
  );
}

const meta = {
  title: "Patterns/In a text box",
  component: InATextBox,
} satisfies Meta<typeof InATextBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CardOpen: Story = { args: { startOpen: true } };
export const Closed: Story = { args: { startOpen: false } };
