package com.collocate.collocation.explain;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * How explanations are written. The model itself is set under {@code collocate.llm}.
 *
 * @param examplesPerPair Example sentences of each pair given to the model as evidence.
 * @param maxAttempts     Drafts to try before giving up on the grounding check.
 * @param cacheSize       Explanations kept in memory; each pair needs explaining once.
 */
@ConfigurationProperties("collocate.explain")
public record ExplainProperties(int examplesPerPair, int maxAttempts, int cacheSize) {
}
