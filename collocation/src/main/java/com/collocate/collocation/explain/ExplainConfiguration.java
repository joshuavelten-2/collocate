package com.collocate.collocation.explain;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.anthropic.client.okhttp.AnthropicOkHttpClient;

/**
 * Picks the {@link ExplanationModel}: Claude when an API key is set, otherwise one that
 * answers 503, so the rest of the service runs without a key (tests, CI, a fresh clone).
 */
@Configuration(proxyBeanMethods = false)
class ExplainConfiguration {

	private static final Logger log = LoggerFactory.getLogger(ExplainConfiguration.class);

	/**
	 * @param properties The key, model and limits.
	 * @return The model that writes explanations.
	 */
	@Bean
	ExplanationModel explanationModel(ExplainProperties properties) {
		if (properties.apiKey() == null || properties.apiKey().isBlank()) {
			log.warn("No ANTHROPIC_API_KEY: /v1/explain is off");
			return (instructions, request) -> {
				throw new ExplainUnavailableException("No API key is configured", null);
			};
		}
		return new ClaudeExplanationModel(AnthropicOkHttpClient.builder().apiKey(properties.apiKey()).build(),
				properties);
	}

}
