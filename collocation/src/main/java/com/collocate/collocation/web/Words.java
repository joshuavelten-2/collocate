package com.collocate.collocation.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Checks the words of a pair in a request body.
 */
final class Words {

	/** Longest noun, particle or verb accepted; dictionary forms are short. */
	static final int MAX_LENGTH = 32;

	private Words() {
	}

	/**
	 * @param name The field, for the error message.
	 * @param word Its value.
	 * @throws ResponseStatusException 400 if the word is missing or too long.
	 */
	static void check(String name, String word) {
		if (word == null || word.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " is required");
		}
		if (word.length() > MAX_LENGTH) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					name + " is longer than " + MAX_LENGTH + " characters");
		}
	}

}
