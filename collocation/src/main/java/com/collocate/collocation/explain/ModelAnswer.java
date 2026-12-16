package com.collocate.collocation.explain;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * A draft explanation as the model returns it, before the grounding check. Also the
 * structured-output schema sent to the model, so the descriptions are part of the prompt.
 *
 * @param explanation   The explanation, citing examples like [2].
 * @param citedExamples The numbers of the examples the explanation cites.
 */
public record ModelAnswer(
		@JsonPropertyDescription("2 to 4 plain English sentences for the learner, citing examples like [2]") String explanation,
		@JsonPropertyDescription("The numbers of every example cited in the explanation") List<Integer> citedExamples) {
}
