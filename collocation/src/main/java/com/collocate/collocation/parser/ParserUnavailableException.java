package com.collocate.collocation.parser;

/**
 * The parser service could not be reached, timed out, or answered with an error.
 */
public class ParserUnavailableException extends RuntimeException {

	/**
	 * @param message What went wrong.
	 * @param cause   The underlying client error.
	 */
	public ParserUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}

}
