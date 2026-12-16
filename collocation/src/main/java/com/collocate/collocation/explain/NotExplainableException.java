package com.collocate.collocation.explain;

/**
 * The request can't be explained from the corpus, e.g. the suggestion isn't a collocation
 * it knows.
 */
public class NotExplainableException extends RuntimeException {

	/**
	 * @param message Why, for the client.
	 */
	public NotExplainableException(String message) {
		super(message);
	}

}
