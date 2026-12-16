package com.collocate.collocation.llm;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.anthropic.client.okhttp.AnthropicOkHttpClient;

/**
 * Picks the {@link LanguageModel}: Claude when an API key is set, otherwise one that
 * always fails, so the rest of the service runs without a key (tests, CI, a fresh clone).
 */
@Configuration(proxyBeanMethods = false)
class LanguageModelConfiguration {

	private static final Logger log = LoggerFactory.getLogger(LanguageModelConfiguration.class);

	/**
	 * @param properties The key, model and limit.
	 * @return The model behind every LLM feature.
	 */
	@Bean
	LanguageModel languageModel(LanguageModelProperties properties) {
		if (properties.apiKey() == null || properties.apiKey().isBlank()) {
			log.warn("No ANTHROPIC_API_KEY: LLM features are off");
			return new LanguageModel() {
				@Override
				public <T> T answer(Prompt prompt, Class<T> shape) {
					throw new LanguageModelUnavailableException("No API key is configured", null);
				}
			};
		}
		return new ClaudeLanguageModel(AnthropicOkHttpClient.builder().apiKey(properties.apiKey()).build(),
				properties);
	}

}
