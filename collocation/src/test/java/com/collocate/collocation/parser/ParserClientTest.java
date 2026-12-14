package com.collocate.collocation.parser;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class ParserClientTest {

	private MockRestServiceServer server;

	private ParserClient client;

	@BeforeEach
	void setUp() {
		RestClient.Builder builder = RestClient.builder().baseUrl("http://parser");
		server = MockRestServiceServer.bindTo(builder).build();
		client = new ParserClient(builder.build());
	}

	@Test
	void returnsThePairsWithTheirOffsets() {
		server.expect(requestTo("http://parser/parse"))
			.andExpect(method(HttpMethod.POST))
			.andExpect(content().json("{\"text\":\"𠮷野さんが泳ぎを学ぶ\"}"))
			.andRespond(withSuccess("""
					{"pairs":[{"noun":"泳ぎ","particle":"を","verb":"学ぶ","start":6,"end":11}]}
					""", MediaType.APPLICATION_JSON));

		assertThat(client.parse("𠮷野さんが泳ぎを学ぶ")).containsExactly(new ParsedPair("泳ぎ", "を", "学ぶ", 6, 11));
		server.verify();
	}

	@Test
	void serverErrorIsUnavailable() {
		server.expect(requestTo("http://parser/parse")).andRespond(withServerError());

		assertThatThrownBy(() -> client.parse("泳ぎを学ぶ")).isInstanceOf(ParserUnavailableException.class);
	}

	@Test
	void rejectedTextIsUnavailable() {
		server.expect(requestTo("http://parser/parse")).andRespond(withStatus(HttpStatus.UNPROCESSABLE_CONTENT));

		assertThatThrownBy(() -> client.parse("泳ぎを学ぶ")).isInstanceOf(ParserUnavailableException.class);
	}

}
