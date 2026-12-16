"""Evaluate the LLM features against the running stack: /v1/explain and /v1/rank.

Needs the stack running (``make up``) with ``ANTHROPIC_API_KEY`` set. Each case is a real,
billed Claude call; repeated runs hit the service's caches until it restarts.

- Explain: the plan's flagged test sentences (section 7) through /v1/check, then
  /v1/explain on each flagged pair. Prints every explanation and how many passed the
  grounding check, for a person to read.
- Rank: sentences where the context, not the learner's verb, decides the best
  suggestion. Prints which ones put the expected verb first.
"""

import json
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass

#: Learner errors from section 7 of collocation-checker-plan.md that should be flagged.
CASES = ["泳ぎを学ぶ", "時間を切る", "妻を会った", "抽選を勝つ", "指図をくれる"]

#: Sentences with 泳ぎを学ぶ, and the verb that should come first: 教える where the context
#: shows teaching (to someone, for someone), 覚える where the subject learns.
RANK_CASES = [
    ("先生は毎年子どもたちに泳ぎを学ぶ。", "教える"),
    ("父は私に泳ぎを学んでくれた。", "教える"),
    ("私は息子に泳ぎを学んであげた。", "教える"),
    ("私は夏休みに泳ぎを学ぶつもりだ。", "覚える"),
    ("兄から泳ぎを学んだ。", "覚える"),
    ("泳ぎを学ぶのは難しい。", "覚える"),
]


@dataclass
class Outcome:
    """What happened to one test sentence.

    :param text: The sentence checked.
    :param status: ``explained``, ``not flagged`` or the HTTP error from /v1/explain.
    :param detail: The explanation, or why there is none.
    """

    text: str
    status: str
    detail: str


class ExplainEval:
    """Checks each case, then explains the first suggestion of its first flagged pair.

    :param base_url: Where the collocation service is, e.g. ``http://localhost:8080``.
    """

    def __init__(self, base_url: str) -> None:
        self.base_url = base_url

    def run(self, cases: list[str]) -> list[Outcome]:
        """Evaluate every case.

        :param cases: Sentences to check.
        :return: One outcome per case, in order.
        """
        return [self.evaluate(text) for text in cases]

    def evaluate(self, text: str) -> Outcome:
        """Check one sentence and explain its first flagged pair.

        :param text: The sentence.
        :return: What happened.
        """
        pairs = self.post("/v1/check", {"text": text})["pairs"]
        flagged = [p for p in pairs if p["flagged"] and p["suggestions"]]
        if not flagged:
            return Outcome(text, "not flagged", "(nothing to explain)")
        pair = flagged[0]
        best = pair["suggestions"][0]
        request = {
            "noun": pair["noun"],
            "particle": pair["particle"],
            "verb": pair["verb"],
            "suggestion": {"particle": best["particle"], "verb": best["verb"]},
        }
        try:
            explanation = self.post("/v1/explain", request)
        except urllib.error.HTTPError as e:
            return Outcome(text, f"HTTP {e.code}", json.load(e).get("detail", ""))
        cited = "\n".join(
            f"    [{c['number']}] {c['example']['sentence']}" for c in explanation["examples"]
        )
        suggestion = pair["noun"] + best["particle"] + best["verb"]
        return Outcome(text, "explained", f"→ {suggestion}\n  {explanation['text']}\n{cited}")

    def post(self, path: str, body: dict) -> dict:
        """POST JSON and return the JSON answer.

        :param path: The path, e.g. ``/v1/check``.
        :param body: The request body.
        :return: The response body.
        :raises urllib.error.HTTPError: If the service answers with an error.
        """
        request = urllib.request.Request(
            self.base_url + path,
            data=json.dumps(body).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=120) as response:
            return json.load(response)


class RankEval:
    """Ranks 泳ぎを学ぶ's suggestions in each sentence and checks which verb comes first.

    :param eval_: Sends the requests.
    """

    def __init__(self, eval_: ExplainEval) -> None:
        self.eval = eval_

    def run(self, cases: list[tuple[str, str]]) -> int:
        """Rank every case and print the order.

        :param cases: Sentences and the verb expected first.
        :return: How many put the expected verb first.
        """
        passed = 0
        for sentence, expected in cases:
            body = {"sentence": sentence, "noun": "泳ぎ", "particle": "を", "verb": "学ぶ"}
            ranking = self.eval.post("/v1/rank", body)
            verbs = [s["verb"] for s in ranking["suggestions"]]
            ok = bool(verbs) and verbs[0] == expected and ranking["byMeaning"]
            passed += ok
            mark = "ok  " if ok else "FAIL"
            print(f"{mark} {sentence} → {verbs} (expected {expected} first)")
        return passed


def main() -> None:
    """Run the evals against the URL given as the only argument, and print the results."""
    base_url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
    explain = ExplainEval(base_url)
    print("== Rank by meaning")
    ranked = RankEval(explain).run(RANK_CASES)
    print(f"Ranked: {ranked} of {len(RANK_CASES)} put the expected verb first\n")
    print("== Explain")
    outcomes = explain.run(CASES)
    for outcome in outcomes:
        print(f"{outcome.text}: {outcome.status}\n  {outcome.detail}\n")
    tried = [o for o in outcomes if o.status != "not flagged"]
    grounded = sum(o.status == "explained" for o in tried)
    skipped = len(outcomes) - len(tried)
    print(f"Grounded: {grounded} of {len(tried)} flagged pairs ({skipped} not flagged)")


if __name__ == "__main__":
    main()
