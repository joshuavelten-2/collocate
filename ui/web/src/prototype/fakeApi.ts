// PROTOTYPE (milestone 6 live editor): canned answers so the look can be judged with good
// suggestions. `surface` is the replacement text for Apply; the real API can't conjugate yet.
import type {
  CheckedPair,
  CollocationApi,
  Example,
  Suggestion,
} from "@collocate/shared";

export type ProtoSuggestion = Suggestion & { surface?: string };
export type ProtoPair = Omit<CheckedPair, "suggestions"> & {
  suggestions: ProtoSuggestion[];
};

interface Entry {
  surface: string;
  noun: string;
  particle: string;
  verb: string;
  freq: number;
  flagged?: boolean;
  enoughData?: boolean;
  suggestions?: ProtoSuggestion[];
}

const s = (
  particle: string,
  verb: string,
  freq: number,
  surface: string,
): ProtoSuggestion => ({
  particle,
  verb,
  freq,
  logdice: 9,
  surface,
});

const ENTRIES: Entry[] = [
  {
    surface: "泳ぎを学んだ",
    noun: "泳ぎ",
    particle: "を",
    verb: "学ぶ",
    freq: 0,
    flagged: true,
    suggestions: [
      s("を", "覚える", 812, "泳ぎを覚えた"),
      s("を", "習う", 640, "泳ぎを習った"),
    ],
  },
  {
    surface: "泳ぎを学ぶ",
    noun: "泳ぎ",
    particle: "を",
    verb: "学ぶ",
    freq: 0,
    flagged: true,
    suggestions: [
      s("を", "覚える", 812, "泳ぎを覚える"),
      s("を", "習う", 640, "泳ぎを習う"),
    ],
  },
  {
    surface: "駅で妻を会った",
    noun: "駅",
    particle: "で",
    verb: "会う",
    freq: 31,
  },
  {
    surface: "妻を会った",
    noun: "妻",
    particle: "を",
    verb: "会う",
    freq: 0,
    flagged: true,
    suggestions: [s("に", "会う", 214, "妻に会った")],
  },
  {
    surface: "抽選を勝つ",
    noun: "抽選",
    particle: "を",
    verb: "勝つ",
    freq: 0,
    flagged: true,
    suggestions: [
      s("に", "当たる", 156, "抽選に当たる"),
      s("で", "当たる", 41, "抽選で当たる"),
    ],
  },
  {
    surface: "宝くじを当たる",
    noun: "宝くじ",
    particle: "を",
    verb: "当たる",
    freq: 0,
    flagged: true,
    suggestions: [s("に", "当たる", 388, "宝くじに当たる")],
  },
  {
    surface: "時間を切れた",
    noun: "時間",
    particle: "を",
    verb: "切れる",
    freq: 0,
    flagged: true,
    suggestions: [s("が", "切れる", 97, "時間が切れた")],
  },
  {
    surface: "ピアノを弾いた",
    noun: "ピアノ",
    particle: "を",
    verb: "弾く",
    freq: 95,
  },
  {
    surface: "鍋奉行を務め",
    noun: "鍋奉行",
    particle: "を",
    verb: "務める",
    freq: 0,
    enoughData: false,
  },
];

export const INITIAL_TEXT =
  "子どもの頃に泳ぎを学んだので、今でも海が好きです。昨日、駅で妻を会った。抽選を勝つなんて夢みたい。週末は友達とピアノを弾いた。父はいつも鍋奉行を務める。";

const EXAMPLES: Record<string, Example[]> = {
  泳ぎを覚える: [
    ex(
      "若いときに泳ぎを覚えておくべきだったのに。",
      "泳ぎを覚え",
      "tatoeba:148845",
    ),
    ex("泳ぎを覚えたいです。", "泳ぎを覚え", "tatoeba:2434603"),
  ],
};

function ex(sentence: string, pair: string, source: string): Example {
  const start = sentence.indexOf(pair);
  return {
    sentence,
    source,
    register: "conv",
    start,
    end: start + pair.length,
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const fakeApi: CollocationApi & {
  check(text: string): Promise<ProtoPair[]>;
} = {
  async check(text) {
    await wait(250);
    const pairs: ProtoPair[] = [];
    for (const entry of ENTRIES) {
      for (
        let at = text.indexOf(entry.surface);
        at >= 0;
        at = text.indexOf(entry.surface, at + 1)
      ) {
        const covered = pairs.some(
          (p) =>
            p.noun === entry.noun &&
            p.verb === entry.verb &&
            p.start <= at &&
            at < p.end,
        );
        if (covered) continue;
        pairs.push({
          start: at,
          end: at + entry.surface.length,
          noun: entry.noun,
          particle: entry.particle,
          verb: entry.verb,
          freq: entry.freq,
          logdice: entry.freq ? 8 : null,
          flagged: entry.flagged ?? false,
          enoughData: entry.enoughData ?? true,
          suggestions: entry.suggestions ?? [],
        });
      }
    }
    return pairs.sort((a, b) => a.start - b.start);
  },
  async examples(pair) {
    await wait(200);
    const key = `${pair.noun}${pair.particle}${pair.verb}`;
    return (
      EXAMPLES[key] ?? [
        ex(`（プロトタイプ用の例文）${key}。`, key, "prototype sample"),
      ]
    );
  },
};
