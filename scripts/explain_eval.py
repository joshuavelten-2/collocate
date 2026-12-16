"""Run the plan's flagged test sentences (section 7) through /v1/check and /v1/explain.

Needs the stack running (``make up``) with ``ANTHROPIC_API_KEY`` set. Each explanation is
a real, billed Claude call; repeated runs hit the service's cache until it restarts.
Prints every explanation and how many passed the grounding check, for a person to read.
"""

import json
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass

#: Learner errors from section 7 of collocation-checker-plan.md that should be flagged.
CASES = ["泳ぎを学ぶ", "時間を切る", "妻を会った", "抽選を勝つ", "指図をくれる"]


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


def main() -> None:
    """Run the eval against the URL given as the only argument, and print the results."""
    base_url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
    outcomes = ExplainEval(base_url).run(CASES)
    for outcome in outcomes:
        print(f"{outcome.text}: {outcome.status}\n  {outcome.detail}\n")
    tried = [o for o in outcomes if o.status != "not flagged"]
    grounded = sum(o.status == "explained" for o in tried)
    skipped = len(outcomes) - len(tried)
    print(f"Grounded: {grounded} of {len(tried)} flagged pairs ({skipped} not flagged)")


if __name__ == "__main__":
    main()
