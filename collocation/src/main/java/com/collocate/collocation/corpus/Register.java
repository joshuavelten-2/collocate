package com.collocate.collocation.corpus;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Whether text is written (Wikipedia) or conversational (Tatoeba). The values are the
 * ones stored in the database and used by the API.
 */
public enum Register {

	WRITTEN("written"), CONVERSATIONAL("conv");

	private final String value;

	Register(String value) {
		this.value = value;
	}

	/**
	 * @return The value stored in the database and used by the API.
	 */
	@JsonValue
	public String value() {
		return value;
	}

	/**
	 * @param value A database or API value, e.g. {@code conv}.
	 * @return The matching register.
	 * @throws IllegalArgumentException If no register has that value.
	 */
	public static Register fromValue(String value) {
		for (Register register : values()) {
			if (register.value.equals(value)) {
				return register;
			}
		}
		throw new IllegalArgumentException("Unknown register: " + value);
	}

}
