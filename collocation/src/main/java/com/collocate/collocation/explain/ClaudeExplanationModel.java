package com.collocate.collocation.explain;

import com.anthropic.client.AnthropicClient;
import com.anthropic.errors.AnthropicException;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.anthropic.models.beta.messages.StructuredMessage;
import com.anthropic.models.beta.messages.StructuredMessageCreateParams;

/**
 * Drafts explanations with Claude, as structured output in the shape of
 * {@link ModelAnswer}. If a safety classifier declines, the API retries on a fallback
 * model by itself (server-side fallbacks).
 */
public class ClaudeExplanationModel implements ExplanationModel {

	private final AnthropicClient client;

	private final ExplainProperties properties;

	/**
	 * @param client     An API client with the key set.
	 * @param properties Model, effort and token limit.
	 */
	public ClaudeExplanationModel(AnthropicClient client, ExplainProperties properties) {
		this.client = client;
		this.properties = properties;
	}

	@Override
	public ModelAnswer write(String instructions, String request) {
		StructuredMessageCreateParams<ModelAnswer> params = MessageCreateParams.builder()
			.model(properties.model())
			.maxTokens(properties.maxTokens())
			.addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
			.fallbacksDefault()
			.system(instructions)
			.addUserMessage(request)
			.outputConfig(ModelAnswer.class, BetaOutputConfig.Effort.of(properties.effort()))
			.build();
		StructuredMessage<ModelAnswer> message;
		try {
			message = client.beta().messages().create(params);
		}
		catch (AnthropicException e) {
			throw new ExplainUnavailableException("Claude API call failed", e);
		}
		if (message.stopReason().filter(BetaStopReason.REFUSAL::equals).isPresent()) {
			throw new ExplainUnavailableException("Claude declined to explain", null);
		}
		if (message.stopReason().filter(BetaStopReason.MAX_TOKENS::equals).isPresent()) {
			throw new ExplainUnavailableException("Claude ran out of tokens", null);
		}
		return message.content()
			.stream()
			.flatMap(block -> block.text().stream())
			.map(text -> text.text())
			.findFirst()
			.orElseThrow(() -> new ExplainUnavailableException("Claude returned no answer", null));
	}

}
