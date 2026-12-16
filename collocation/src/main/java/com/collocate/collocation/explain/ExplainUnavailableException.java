package com.collocate.collocation.explain;

/**
 * The model could not write an explanation: no API key, the API is down or rate limited,
 * or it declined.
 */
public class ExplainUnavailableException extends RuntimeException {

	/**
	 * @param message What failed, for the log.
	 * @param cause   The underlying error, or {@code null}.
	 */
	public ExplainUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}

}
