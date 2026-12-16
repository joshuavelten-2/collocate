package com.collocate.collocation.explain;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Holds a draft to its evidence, so the learner never sees Japanese or citations the
 * corpus didn't supply. The model is told these rules; this checks it kept them.
 */
final class GroundingCheck {

	/** Longest explanation shown; the card has room for a few sentences. */
	static final int MAX_LENGTH = 800;

	// Two or more Japanese characters in a row. Single characters (a particle such as に)
	// are allowed anywhere: they carry no claim of their own.
	private static final Pattern JAPANESE = Pattern
		.compile("[\\p{IsHan}\\p{IsHiragana}\\p{IsKatakana}ー々〜～]{2,}");

	private static final Pattern CITATION = Pattern.compile("\\[(\\d+)]");

	private GroundingCheck() {
	}

	/**
	 * Find what a draft gets wrong.
	 *
	 * @param answer   The draft.
	 * @param evidence What it may use.
	 * @return The problems, worded for the model to fix; empty if the draft is grounded.
	 */
	static List<String> problems(ModelAnswer answer, Evidence evidence) {
		List<String> problems = new ArrayList<>();
		String text = answer.explanation() == null ? "" : answer.explanation().strip();
		if (text.isEmpty()) {
			return List.of("the explanation is empty");
		}
		if (text.length() > MAX_LENGTH) {
			problems.add("the explanation is longer than " + MAX_LENGTH + " characters");
		}

		Set<Integer> numbers = evidence.examples()
			.stream()
			.map(Evidence.NumberedExample::number)
			.collect(Collectors.toSet());
		Set<Integer> inText = new LinkedHashSet<>();
		Matcher citation = CITATION.matcher(text);
		while (citation.find()) {
			inText.add(Integer.parseInt(citation.group(1)));
		}
		Set<Integer> listed = answer.citedExamples() == null ? Set.of() : new LinkedHashSet<>(answer.citedExamples());
		for (int n : union(inText, listed)) {
			if (!numbers.contains(n)) {
				problems.add("it cites [" + n + "], which is not one of the examples");
			}
		}
		if (!inText.equals(listed)) {
			problems.add("citedExamples " + listed + " does not match the citations in the text " + inText);
		}
		if (!numbers.isEmpty() && inText.isEmpty()) {
			problems.add("it cites no example, though examples were given");
		}

		List<String> sources = evidence.sources();
		Matcher japanese = JAPANESE.matcher(text);
		Set<String> unsupported = new LinkedHashSet<>();
		while (japanese.find()) {
			String run = japanese.group().replaceAll("^[〜～]+|[〜～]+$", "");
			if (run.codePointCount(0, run.length()) >= 2 && sources.stream().noneMatch(s -> s.contains(run))) {
				unsupported.add(run);
			}
		}
		if (!unsupported.isEmpty()) {
			problems.add("it writes Japanese that is not in the evidence: " + String.join(", ", unsupported));
		}
		return problems;
	}

	private static Set<Integer> union(Set<Integer> a, Set<Integer> b) {
		Set<Integer> all = new LinkedHashSet<>(a);
		all.addAll(b);
		return all;
	}

}
