package com.collocate.collocation.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.collocate.collocation.explain.NotExplainableException;
import com.collocate.collocation.explain.UngroundedExplanationException;
import com.collocate.collocation.llm.LanguageModelUnavailableException;

/**
 * Turns explain failures into problem details the UI can show.
 */
@RestControllerAdvice
class ExplainErrorHandler {

	private static final Logger log = LoggerFactory.getLogger(ExplainErrorHandler.class);

	/**
	 * @param e The suggestion the corpus doesn't know.
	 * @return A 422 problem detail.
	 */
	@ExceptionHandler(NotExplainableException.class)
	ProblemDetail notExplainable(NotExplainableException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage());
	}

	/**
	 * @param e The model failure.
	 * @return A 503 problem detail.
	 */
	@ExceptionHandler(LanguageModelUnavailableException.class)
	ProblemDetail unavailable(LanguageModelUnavailableException e) {
		log.warn("Explanation unavailable", e);
		return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
				"Explanations are unavailable right now; try again shortly.");
	}

	/**
	 * @param e Every draft failed the grounding check.
	 * @return A 502 problem detail.
	 */
	@ExceptionHandler(UngroundedExplanationException.class)
	ProblemDetail ungrounded(UngroundedExplanationException e) {
		log.warn(e.getMessage());
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_GATEWAY,
				"Couldn't write an explanation that sticks to the corpus evidence.");
	}

}
