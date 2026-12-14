package com.collocate.collocation.scoring;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Thresholds of the flag rule. They suit the thin Tatoeba-only corpus; raise them as the
 * corpus grows (milestone 6) and tune them on the test set (milestone 7).
 *
 * @param minNounFreq        A noun in fewer pairs than this is not judged: no flag, no
 *                           suggestions.
 * @param minPairFreq        A pair seen fewer times than this may be flagged; 1 means
 *                           only unseen pairs.
 * @param minSuggestionFreq  Fewest occurrences a collocation needs to be suggested.
 * @param suggestionsPerPair Suggestions returned with each flagged pair by {@code /v1/check}.
 */
@ConfigurationProperties("collocate.scoring")
public record ScoringProperties(int minNounFreq, int minPairFreq, int minSuggestionFreq, int suggestionsPerPair) {
}
