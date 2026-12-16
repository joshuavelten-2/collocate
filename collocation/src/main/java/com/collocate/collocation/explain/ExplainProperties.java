package com.collocate.collocation.explain;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * How explanations are written.
 *
 * @param apiKey          Anthropic API key; blank turns {@code /v1/explain} off (503).
 * @param model           Claude model id.
 * @param effort          How hard the model thinks: low, medium, high, xhigh or max.
 * @param maxTokens       Most tokens one answer may use, thinking included.
 * @param examplesPerPair Example sentences of each pair given to the model as evidence.
 * @param maxAttempts     Drafts to try before giving up on the grounding check.
 * @param cacheSize       Explanations kept in memory; each pair needs explaining once.
 */
@ConfigurationProperties("collocate.explain")
public record ExplainProperties(String apiKey, String model, String effort, long maxTokens, int examplesPerPair,
		int maxAttempts, int cacheSize) {
}
