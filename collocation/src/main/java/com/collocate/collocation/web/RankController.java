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
import com.collocate.collocation.rank.RankProperties;
import com.collocate.collocation.rank.RankService;
import com.collocate.collocation.rank.Ranking;

/**
 * {@code POST /v1/rank}: a pair's suggestions, ordered by how well each fits the sentence.
 */
@RestController
@RequestMapping("/v1")
public class RankController {

	private final RankService service;

	private final RankProperties properties;

	/**
	 * @param service    Orders the suggestions.
	 * @param properties The longest sentence accepted.
	 */
	public RankController(RankService service, RankProperties properties) {
		this.service = service;
		this.properties = properties;
	}

	/**
	 * Order a pair's suggestions for the sentence it was written in.
	 *
	 * @param request The sentence and the pair.
	 * @return The suggestions, best for the sentence first.
	 * @throws ResponseStatusException 400 if the sentence or a word is missing or too long.
	 */
	@Operation(summary = "Rank a pair's suggestions by meaning",
			description = "The same suggestions /v1/check gives, ordered by an LLM by how well each keeps "
					+ "what the sentence says, then by logDice. The LLM can only reorder them; if its answer "
					+ "isn't an order of exactly these suggestions, or it is unavailable, they come back in the "
					+ "corpus's order with byMeaning: false. Cached per sentence and pair.")
	@ApiResponse(responseCode = "200", description = "The suggestions in order")
	@ApiResponse(responseCode = "400", description = "Sentence or word missing or too long",
			content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
	@PostMapping("/rank")
	public Ranking rank(@RequestBody RankRequest request) {
		String sentence = request.sentence();
		if (sentence == null || sentence.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sentence is required");
		}
		if (sentence.length() > properties.maxSentenceLength()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"sentence is longer than " + properties.maxSentenceLength() + " characters");
		}
		Words.check("noun", request.noun());
		Words.check("particle", request.particle());
		Words.check("verb", request.verb());
		return service.rank(sentence.strip(), new PairKey(request.noun(), request.particle(), request.verb()));
	}

	/**
	 * Body of {@code POST /v1/rank}.
	 *
	 * @param sentence The learner's sentence containing the pair.
	 * @param noun     Dictionary form of the pair's noun.
	 * @param particle The pair's particle.
	 * @param verb     Dictionary form of the pair's verb or adjective.
	 */
	public record RankRequest(@Schema(example = "泳ぎを学ぶのは難しい。", maxLength = 200) String sentence,
			@Schema(example = "泳ぎ") String noun, @Schema(example = "を") String particle,
			@Schema(example = "学ぶ") String verb) {
	}

}
