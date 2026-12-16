package com.collocate.collocation.llm;

/**
 * The model could not answer: no API key, the API is down or rate limited, or it declined.
 */
public class LanguageModelUnavailableException extends RuntimeException {

	/**
	 * @param message What failed, for the log.
	 * @param cause   The underlying error, or {@code null}.
	 */
	public LanguageModelUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}

}
