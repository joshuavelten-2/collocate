package com.collocate.collocation.llm;

import java.util.Locale;

import com.anthropic.client.AnthropicClient;
import com.anthropic.errors.AnthropicException;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.anthropic.models.beta.messages.StructuredMessage;
import com.anthropic.models.beta.messages.StructuredMessageCreateParams;

/**
 * Answers with Claude, as structured output. If a safety classifier declines, the API
 * retries on a fallback model by itself (server-side fallbacks).
 */
public class ClaudeLanguageModel implements LanguageModel {

	private final AnthropicClient client;

	private final LanguageModelProperties properties;

	/**
	 * @param client     An API client with the key set.
	 * @param properties Model and token limit.
	 */
	public ClaudeLanguageModel(AnthropicClient client, LanguageModelProperties properties) {
		this.client = client;
		this.properties = properties;
	}

	@Override
	public <T> T answer(Prompt prompt, Class<T> shape) {
		StructuredMessageCreateParams<T> params = MessageCreateParams.builder()
			.model(properties.model())
			.maxTokens(properties.maxTokens())
			.addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
			.fallbacksDefault()
			.system(prompt.instructions())
			.addUserMessage(prompt.request())
			.outputConfig(shape, BetaOutputConfig.Effort.of(prompt.effort().name().toLowerCase(Locale.ROOT)))
			.build();
		StructuredMessage<T> message;
		try {
			message = client.beta().messages().create(params);
		}
		catch (AnthropicException e) {
			throw new LanguageModelUnavailableException("Claude API call failed", e);
		}
		if (message.stopReason().filter(BetaStopReason.REFUSAL::equals).isPresent()) {
			throw new LanguageModelUnavailableException("Claude declined to answer", null);
		}
		if (message.stopReason().filter(BetaStopReason.MAX_TOKENS::equals).isPresent()) {
			throw new LanguageModelUnavailableException("Claude ran out of tokens", null);
		}
		return message.content()
			.stream()
			.flatMap(block -> block.text().stream())
			.map(text -> text.text())
			.findFirst()
			.orElseThrow(() -> new LanguageModelUnavailableException("Claude returned no answer", null));
	}

}
