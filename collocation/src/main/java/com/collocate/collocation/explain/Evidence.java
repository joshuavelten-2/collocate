package com.collocate.collocation.explain;

import java.util.List;

import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairStats;

/**
 * Everything the corpus knows that an explanation may use. The model sees this and nothing
 * else about the pairs, and the grounding check holds the draft to it.
 *
 * @param learners   The learner's pair, with its count.
 * @param suggestion The collocation suggested instead, with its count.
 * @param examples   Example sentences of both pairs, numbered from 1 in order.
 */
public record Evidence(PairStats learners, PairStats suggestion, List<NumberedExample> examples) {

	/**
	 * Text a draft's Japanese must come from: both pairs and every example sentence.
	 *
	 * @return The texts.
	 */
	public List<String> sources() {
		var sources = new java.util.ArrayList<String>();
		sources.add(ExplanationPrompt.pairText(learners.key()));
		sources.add(ExplanationPrompt.pairText(suggestion.key()));
		examples.forEach(e -> sources.add(e.example().sentence()));
		return sources;
	}

	/**
	 * An example sentence as the model sees it.
	 *
	 * @param number  Its number in the prompt, from 1.
	 * @param ofLearnersPair  {@code true} for an example of the learner's pair, {@code false} for
	 *                one of the suggestion.
	 * @param example The sentence.
	 */
	public record NumberedExample(int number, boolean ofLearnersPair, Example example) {
	}

}
