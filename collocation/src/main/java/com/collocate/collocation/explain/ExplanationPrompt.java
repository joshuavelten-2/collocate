package com.collocate.collocation.explain;

import java.util.List;
import java.util.stream.Collectors;

import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;

/**
 * The words sent to the model: fixed instructions, and a request built from the evidence.
 */
final class ExplanationPrompt {

	/** The same for every request. */
	static final String INSTRUCTIONS = """
			You explain to a learner of Japanese why native writers use one word pairing \
			instead of the one the learner wrote. Write 2 to 4 plain English sentences, \
			with no headings or lists.

			Rules:
			- Base every claim on the evidence in the request: the corpus counts and the \
			numbered example sentences. Do not add meanings, grammar rules or usage notes \
			that the evidence does not show. If the evidence is thin, say so plainly \
			instead of filling the gap.
			- Do not guess what the learner meant, and do not claim the suggestion means \
			what they wanted: the corpus shows only what natives write, not the \
			learner's intent.
			- You may name the pattern the examples show, for example which particle \
			marks the person someone meets, when the examples make it visible.
			- Cite example sentences by number in square brackets, like [2]. Do not copy \
			whole sentences. List every number you cite in citedExamples.
			- Every piece of Japanese you write must appear exactly in the evidence: in \
			one of the two pairs or in an example sentence. Write no other Japanese words, \
			readings or conjugations.
			""";

	private ExplanationPrompt() {
	}

	/**
	 * The request for one pair.
	 *
	 * @param evidence What the corpus knows.
	 * @param problems What was wrong with the last draft; empty on the first try.
	 * @return The request text.
	 */
	static String request(Evidence evidence, List<String> problems) {
		var text = new StringBuilder();
		text.append("The learner wrote ")
			.append(describe(evidence.learners()))
			.append("\nNatives write instead ")
			.append(describe(evidence.suggestion()))
			.append("\n\nExamples of ")
			.append(pairText(evidence.suggestion().key()))
			.append(":\n")
			.append(examples(evidence, false))
			.append("\nExamples of ")
			.append(pairText(evidence.learners().key()))
			.append(":\n")
			.append(examples(evidence, true));
		if (!problems.isEmpty()) {
			text.append("\nYour last draft broke the rules: ")
				.append(String.join("; ", problems))
				.append(". Write it again, following every rule.\n");
		}
		return text.toString();
	}

	/**
	 * A pair as one string, e.g. 妻に会う.
	 *
	 * @param key The pair.
	 * @return Noun, particle and verb, joined.
	 */
	static String pairText(PairKey key) {
		return key.noun() + key.particle() + key.verb();
	}

	private static String describe(PairStats stats) {
		String seen = switch (stats.freq()) {
			case 0 -> "is not in the corpus";
			case 1 -> "is in the corpus once";
			default -> "is in the corpus " + stats.freq() + " times";
		};
		PairKey key = stats.key();
		return pairText(key) + " (noun " + key.noun() + ", particle " + key.particle() + ", verb " + key.verb()
				+ "). It " + seen + ".";
	}

	private static String examples(Evidence evidence, boolean ofLearnersPair) {
		String lines = evidence.examples()
			.stream()
			.filter(e -> e.ofLearnersPair() == ofLearnersPair)
			.map(e -> "[" + e.number() + "] " + e.example().sentence() + "\n")
			.collect(Collectors.joining());
		return lines.isEmpty() ? "(none)\n" : lines;
	}

}
