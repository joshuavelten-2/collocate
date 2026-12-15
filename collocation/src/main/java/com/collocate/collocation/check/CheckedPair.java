package com.collocate.collocation.check;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import com.collocate.collocation.corpus.Suggestion;

/**
 * One pair of the learner's text, with the corpus's verdict on it.
 *
 * @param start       Start of the pair in the text, in UTF-16 code units (ADR-0003).
 * @param end         End of the pair (exclusive), in UTF-16 code units. Pairs may overlap.
 * @param noun        Dictionary form of the noun.
 * @param particle    The case particle.
 * @param verb        Dictionary form of the verb or adjective.
 * @param freq        Occurrences of the pair in the corpus; 0 if unseen.
 * @param logdice     The pair's logDice score, or {@code null} if unseen.
 * @param flagged     Whether the pair is highlighted as unnatural.
 * @param enoughData  {@code false} if the corpus knows too little about the noun to judge
 *                    the pair; it is then never flagged.
 * @param suggestions Collocations to use instead, strongest first; empty unless flagged.
 */
public record CheckedPair(int start, int end, String noun, String particle, String verb, int freq,
		@Schema(types = { "number", "null" }, format = "double") Double logdice,
		boolean flagged, boolean enoughData, List<Suggestion> suggestions) {
}
