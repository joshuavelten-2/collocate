package com.collocate.collocation.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.collocate.collocation.parser.ParserUnavailableException;

/**
 * Answers 503 when the parser service is down, slow or failing, so clients can tell it
 * apart from a bug in this service.
 */
@RestControllerAdvice
class ParserErrorHandler {

	private static final Logger log = LoggerFactory.getLogger(ParserErrorHandler.class);

	/**
	 * @param e The parser failure.
	 * @return A 503 problem detail.
	 */
	@ExceptionHandler(ParserUnavailableException.class)
	ProblemDetail parserUnavailable(ParserUnavailableException e) {
		log.warn("Parser service unavailable", e);
		return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
				"The parser service is unavailable; try again shortly.");
	}

}
