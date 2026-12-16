package com.collocate.collocation.llm;

/**
 * Answers a prompt in a fixed shape. The only code that talks to an LLM, so the provider
 * can change (or a fake stand in for tests) without touching what is asked or how the
 * answer is checked.
 */
public interface LanguageModel {

	/**
	 * Answer a prompt.
	 *
	 * @param <T>    The answer's type.
	 * @param prompt What to ask.
	 * @param shape  The answer's type, a record: its fields and their
	 *               {@code @JsonPropertyDescription}s are the schema the model fills in.
	 * @return The answer, not yet checked.
	 * @throws LanguageModelUnavailableException If the model can't be reached or declines.
	 */
	<T> T answer(Prompt prompt, Class<T> shape);

	/**
	 * A request to the model.
	 *
	 * @param instructions The fixed rules for this kind of request.
	 * @param request      The data of this request.
	 * @param effort       How hard the model should think.
	 */
	record Prompt(String instructions, String request, Effort effort) {
	}

	/** How hard the model thinks: cheaper and faster, or more careful. */
	enum Effort {
		/** Quick judgements, e.g. putting candidates in order. */
		LOW,
		/** Writing for the learner. */
		MEDIUM
	}

}
