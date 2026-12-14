package com.collocate.collocation.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import com.collocate.collocation.check.CheckedPair;
import com.collocate.collocation.check.CollocationService;
import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.Register;
import com.collocate.collocation.corpus.Suggestion;
import com.collocate.collocation.parser.ParserClient;

/**
 * The public API: {@code /v1/check}, {@code /v1/suggest} and {@code /v1/examples}.
 */
@RestController
@RequestMapping("/v1")
public class CollocationController {

	static final int MAX_SUGGEST_LIMIT = 50;

	static final int MAX_EXAMPLES_LIMIT = 20;

	private final CollocationService service;

	/**
	 * @param service The domain logic.
	 */
	public CollocationController(CollocationService service) {
		this.service = service;
	}

	/**
	 * Score every pair in a text.
	 *
	 * @param request The text.
	 * @return Every pair in the text, flagged or not.
	 * @throws ResponseStatusException 400 if the text is missing or too long.
	 */
	@Operation(summary = "Check every pair in a text",
			description = "Flags pairs that are rare or unseen in the corpus when it has better collocations "
					+ "for the noun. Pairs whose noun the corpus barely knows have enoughData: false and are "
					+ "never flagged.")
	@ApiResponse(responseCode = "200", description = "Every pair in the text, flagged or not")
	@ApiResponse(responseCode = "400", description = "Text missing or longer than 5,000 UTF-16 units",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@ApiResponse(responseCode = "503", description = "The parser service is unavailable",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@PostMapping("/check")
	public CheckResponse check(@RequestBody CheckRequest request) {
		if (request.text() == null) {
			throw badRequest("text is required");
		}
		if (request.text().length() > ParserClient.MAX_TEXT_LENGTH) {
			throw badRequest("text is longer than " + ParserClient.MAX_TEXT_LENGTH + " characters");
		}
		return new CheckResponse(service.check(request.text()));
	}

	/**
	 * Suggest collocations that could replace a pair.
	 *
	 * @param noun     Dictionary form of the noun.
	 * @param particle The case particle.
	 * @param verb     Dictionary form of the verb or adjective.
	 * @param limit    Most suggestions to return, 1 to {@value #MAX_SUGGEST_LIMIT}.
	 * @return The suggestions, strongest first.
	 * @throws ResponseStatusException 400 if the limit is out of range.
	 */
	@Operation(summary = "Suggest collocations for a pair",
			description = "Collocations with the same noun that share the particle or the verb, strongest "
					+ "(logDice) first, whether or not the pair itself would be flagged.")
	@GetMapping("/suggest")
	public SuggestResponse suggest(
			@Parameter(description = "Dictionary form of the noun", example = "泳ぎ") @RequestParam String noun,
			@Parameter(description = "Case particle", example = "を") @RequestParam String particle,
			@Parameter(description = "Dictionary form of the verb or adjective", example = "学ぶ") @RequestParam String verb,
			@Parameter(description = "Most suggestions to return, 1 to 50") @RequestParam(defaultValue = "10") int limit) {
		checkLimit(limit, MAX_SUGGEST_LIMIT);
		return new SuggestResponse(service.suggest(new PairKey(noun, particle, verb), limit));
	}

	/**
	 * Find example sentences of a pair.
	 *
	 * @param noun     Dictionary form of the noun.
	 * @param particle The case particle.
	 * @param verb     Dictionary form of the verb or adjective.
	 * @param register {@code written} or {@code conv} for one register only; omit for any.
	 * @param limit    Most examples to return, 1 to {@value #MAX_EXAMPLES_LIMIT}.
	 * @return The examples.
	 * @throws ResponseStatusException 400 if the limit is out of range.
	 */
	@Operation(summary = "Find example sentences of a pair",
			description = "Real corpus sentences, with the pair's position (UTF-16 units) and the source to "
					+ "attribute.")
	@GetMapping("/examples")
	public ExamplesResponse examples(
			@Parameter(description = "Dictionary form of the noun", example = "泳ぎ") @RequestParam String noun,
			@Parameter(description = "Case particle", example = "を") @RequestParam String particle,
			@Parameter(description = "Dictionary form of the verb or adjective", example = "覚える") @RequestParam String verb,
			@Parameter(description = "Only examples from one register; omit for any",
					schema = @Schema(allowableValues = { "written", "conv" })) @RequestParam(required = false) Register register,
			@Parameter(description = "Most examples to return, 1 to 20") @RequestParam(defaultValue = "5") int limit) {
		checkLimit(limit, MAX_EXAMPLES_LIMIT);
		return new ExamplesResponse(service.examples(new PairKey(noun, particle, verb), register, limit));
	}

	private static void checkLimit(int limit, int max) {
		if (limit < 1 || limit > max) {
			throw badRequest("limit must be between 1 and " + max);
		}
	}

	private static ResponseStatusException badRequest(String reason) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
	}

	/**
	 * Body of {@code POST /v1/check}.
	 *
	 * @param text Japanese text of one or more sentences.
	 */
	public record CheckRequest(@Schema(example = "泳ぎを学ぶのは難しい", maxLength = 5000) String text) {
	}

	/**
	 * Response of {@code POST /v1/check}.
	 *
	 * @param pairs Every pair in the text, in order of their nouns.
	 */
	public record CheckResponse(List<CheckedPair> pairs) {
	}

	/**
	 * Response of {@code GET /v1/suggest}.
	 *
	 * @param suggestions Collocations with the same noun, strongest first.
	 */
	public record SuggestResponse(List<Suggestion> suggestions) {
	}

	/**
	 * Response of {@code GET /v1/examples}.
	 *
	 * @param examples Corpus sentences containing the pair.
	 */
	public record ExamplesResponse(List<Example> examples) {
	}

}
