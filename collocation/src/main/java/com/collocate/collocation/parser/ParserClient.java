package com.collocate.collocation.parser;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Calls the parser service's {@code POST /parse} (ADR-0005, ADR-0006): text in, pairs out.
 * One call per check request; the parser splits the text into sentences itself.
 */
public class ParserClient {

	/**
	 * Longest text the parser accepts. Mirrors {@code MAX_TEXT_LENGTH} in
	 * {@code nlp/parser/src/parser/schemas.py}, which counts code points. Callers check
	 * {@link String#length()}, which counts UTF-16 units and so is never more lenient.
	 */
	public static final int MAX_TEXT_LENGTH = 5_000;

	private final RestClient restClient;

	/**
	 * @param restClient A client whose base URL is the parser service.
	 */
	public ParserClient(RestClient restClient) {
		this.restClient = restClient;
	}

	/**
	 * Find every pair in a text.
	 *
	 * @param text Japanese text of one or more sentences, at most {@link #MAX_TEXT_LENGTH}.
	 * @return The pairs, in order of their nouns, with offsets in UTF-16 code units.
	 * @throws ParserUnavailableException If the parser cannot be reached or fails.
	 */
	public List<ParsedPair> parse(String text) {
		ParseResponse response;
		try {
			response = restClient.post()
				.uri("/parse")
				.contentType(MediaType.APPLICATION_JSON)
				.body(new ParseRequest(text))
				.retrieve()
				.body(ParseResponse.class);
		}
		catch (RestClientException e) {
			throw new ParserUnavailableException("Parser service call failed", e);
		}
		if (response == null || response.pairs() == null) {
			throw new ParserUnavailableException("Parser service returned no pairs", null);
		}
		return response.pairs();
	}

	/**
	 * Body of {@code POST /parse}.
	 *
	 * @param text The text to parse.
	 */
	record ParseRequest(String text) {
	}

	/**
	 * Body of the parser's response.
	 *
	 * @param pairs Every pair in the text.
	 */
	record ParseResponse(List<ParsedPair> pairs) {
	}

}
