package com.collocate.collocation.explain;

import java.util.List;

/**
 * Why natives write the suggestion instead of the learner's pair, grounded in the corpus.
 *
 * @param text     2 to 4 sentences of plain English, citing examples like [2].
 * @param examples The examples the text cites, by their numbers in it.
 */
public record Explanation(String text, List<Evidence.NumberedExample> examples) {
}
