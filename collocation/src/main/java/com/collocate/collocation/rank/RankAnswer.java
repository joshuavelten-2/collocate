package com.collocate.collocation.rank;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * The model's order of the candidates. Also the structured-output schema sent to it.
 *
 * @param order Every candidate's number exactly once, best replacement first.
 */
public record RankAnswer(
		@JsonPropertyDescription("Every candidate number exactly once, best replacement for this sentence first") List<Integer> order) {
}
