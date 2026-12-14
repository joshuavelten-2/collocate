package com.collocate.collocation.web;

import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

import com.collocate.collocation.corpus.Register;

/**
 * Reads a {@code register} query parameter by its API value ({@code written} or
 * {@code conv}) rather than the enum constant's name. Spring Boot registers converter
 * beans with Spring MVC; an unknown value becomes a 400.
 */
@Component
class RegisterConverter implements Converter<String, Register> {

	/**
	 * @param source The parameter's value.
	 * @return The register.
	 * @throws IllegalArgumentException If no register has that value.
	 */
	@Override
	public Register convert(String source) {
		return Register.fromValue(source);
	}

}
