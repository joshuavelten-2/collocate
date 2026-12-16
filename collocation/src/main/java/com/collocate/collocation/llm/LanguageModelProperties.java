package com.collocate.collocation.llm;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Which LLM answers, for every feature that uses one.
 *
 * @param apiKey    Anthropic API key; blank turns the LLM features off (503).
 * @param model     Claude model id.
 * @param maxTokens Most tokens one answer may use, thinking included.
 */
@ConfigurationProperties("collocate.llm")
public record LanguageModelProperties(String apiKey, String model, long maxTokens) {
}
