package com.collocate.collocation.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.explain.ExplainService;
import com.collocate.collocation.explain.Explanation;

/**
 * {@code POST /v1/explain}: an LLM explains a suggestion from the corpus evidence.
 */
@RestController
@RequestMapping("/v1")
public class ExplainController {

	/** Longest noun, particle or verb accepted; dictionary forms are short. */
	static final int MAX_WORD_LENGTH = 32;

	private final ExplainService service;

	/**
	 * @param service Gathers evidence and writes explanations.
	 */
	public ExplainController(ExplainService service) {
		this.service = service;
	}

	/**
	 * Explain why natives write a suggestion instead of the learner's pair.
	 *
	 * @param request The pair and the suggestion.
	 * @return The explanation, with the examples it cites.
	 * @throws ResponseStatusException 400 if a word is missing or too long.
	 */
	@Operation(summary = "Explain a suggestion",
			description = "An LLM explains why natives write the suggestion instead of the pair, using only "
					+ "the corpus counts and example sentences. Drafts that cite examples or write Japanese not "
					+ "in that evidence are rejected. Each pair and suggestion is explained once, then cached.")
	@ApiResponse(responseCode = "200", description = "The explanation")
	@ApiResponse(responseCode = "400", description = "A word is missing or longer than 32 characters",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@ApiResponse(responseCode = "422", description = "The suggestion is not a collocation the corpus knows",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@ApiResponse(responseCode = "502", description = "No draft passed the grounding check",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@ApiResponse(responseCode = "503", description = "The model is unavailable or not configured",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@PostMapping("/explain")
	public Explanation explain(@RequestBody ExplainRequest request) {
		if (request.suggestion() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "suggestion is required");
		}
		check("noun", request.noun());
		check("particle", request.particle());
		check("verb", request.verb());
		check("suggestion.particle", request.suggestion().particle());
		check("suggestion.verb", request.suggestion().verb());
		return service.explain(new PairKey(request.noun(), request.particle(), request.verb()),
				new PairKey(request.noun(), request.suggestion().particle(), request.suggestion().verb()));
	}

	private static void check(String name, String word) {
		if (word == null || word.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " is required");
		}
		if (word.length() > MAX_WORD_LENGTH) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					name + " is longer than " + MAX_WORD_LENGTH + " characters");
		}
	}

	/**
	 * Body of {@code POST /v1/explain}.
	 *
	 * @param noun       Dictionary form of the pair's noun; the suggestion keeps it.
	 * @param particle   The learner's particle.
	 * @param verb       Dictionary form of the learner's verb or adjective.
	 * @param suggestion The collocation suggested instead.
	 */
	public record ExplainRequest(@Schema(example = "妻") String noun, @Schema(example = "を") String particle,
			@Schema(example = "会う") String verb, SuggestionRef suggestion) {
	}

	/**
	 * A suggestion by its particle and verb; it keeps the pair's noun.
	 *
	 * @param particle The case particle.
	 * @param verb     Dictionary form of the verb or adjective.
	 */
	public record SuggestionRef(@Schema(example = "に") String particle, @Schema(example = "会う") String verb) {
	}

}
