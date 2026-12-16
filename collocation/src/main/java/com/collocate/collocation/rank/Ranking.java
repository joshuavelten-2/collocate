package com.collocate.collocation.rank;

import java.util.List;

import com.collocate.collocation.corpus.Suggestion;

/**
 * A pair's suggestions in the order to show them.
 *
 * @param suggestions The corpus's suggestions for the pair, best first.
 * @param byMeaning   {@code true} if an LLM ordered them by how well each fits the
 *                    sentence; {@code false} if they are in the corpus's order (logDice),
 *                    because there was nothing to order or the LLM was unavailable.
 */
public record Ranking(List<Suggestion> suggestions, boolean byMeaning) {
}
