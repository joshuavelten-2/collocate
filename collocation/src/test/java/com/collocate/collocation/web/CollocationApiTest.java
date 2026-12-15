package com.collocate.collocation.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.collocate.collocation.TestcontainersConfiguration;
import com.collocate.collocation.parser.ParsedPair;
import com.collocate.collocation.parser.ParserClient;
import com.collocate.collocation.parser.ParserUnavailableException;

/**
 * The public API end to end, against a real Postgres with the fixture corpus and a stub
 * parser.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/fixture-corpus.sql")
class CollocationApiTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ParserClient parser;

	private ResultActions check(String text, ParsedPair... parsed) throws Exception {
		given(parser.parse(text)).willReturn(List.of(parsed));
		return mvc.perform(post("/v1/check").contentType(MediaType.APPLICATION_JSON)
			.content("{\"text\":\"" + text + "\"}"));
	}

	@Test
	void flagsAnUnseenPairAndSuggestsReliableCollocations() throws Exception {
		check("𠮷野さんが泳ぎを学ぶ", new ParsedPair("泳ぎ", "を", "学ぶ", 6, 11)).andExpect(status().isOk())
			.andExpect(jsonPath("$.pairs", hasSize(1)))
			.andExpect(jsonPath("$.pairs[0].start").value(6))
			.andExpect(jsonPath("$.pairs[0].end").value(11))
			.andExpect(jsonPath("$.pairs[0].freq").value(0))
			.andExpect(jsonPath("$.pairs[0].logdice").value(nullValue()))
			.andExpect(jsonPath("$.pairs[0].flagged").value(true))
			.andExpect(jsonPath("$.pairs[0].enoughData").value(true))
			// 泳ぎをこわい (10.54) and 泳ぎを習う are seen once only, so not suggested.
			.andExpect(jsonPath("$.pairs[0].suggestions[*].verb", contains("覚える", "教える")));
	}

	@Test
	void doesNotFlagASeenPair() throws Exception {
		check("泳ぎを覚えた", new ParsedPair("泳ぎ", "を", "覚える", 0, 5)).andExpect(status().isOk())
			.andExpect(jsonPath("$.pairs[0].freq").value(2))
			.andExpect(jsonPath("$.pairs[0].logdice").value(7.39))
			.andExpect(jsonPath("$.pairs[0].flagged").value(false))
			.andExpect(jsonPath("$.pairs[0].enoughData").value(true))
			.andExpect(jsonPath("$.pairs[0].suggestions", hasSize(0)));
	}

	@Test
	void suggestsAnotherParticleForAParticleError() throws Exception {
		check("妻を会った", new ParsedPair("妻", "を", "会う", 0, 4)).andExpect(status().isOk())
			.andExpect(jsonPath("$.pairs[0].flagged").value(true))
			.andExpect(jsonPath("$.pairs[0].suggestions[0].particle").value("に"))
			.andExpect(jsonPath("$.pairs[0].suggestions[0].verb").value("会う"));
	}

	@Test
	void doesNotJudgeANounSeenOnce() throws Exception {
		check("抽選を勝つ", new ParsedPair("抽選", "を", "勝つ", 0, 5)).andExpect(status().isOk())
			.andExpect(jsonPath("$.pairs[0].flagged").value(false))
			.andExpect(jsonPath("$.pairs[0].enoughData").value(false))
			.andExpect(jsonPath("$.pairs[0].suggestions", hasSize(0)));
	}

	@Test
	void doesNotJudgeAnUnknownNoun() throws Exception {
		check("𠮷野が来る", new ParsedPair("𠮷野", "が", "来る", 0, 5)).andExpect(status().isOk())
			.andExpect(jsonPath("$.pairs[0].flagged").value(false))
			.andExpect(jsonPath("$.pairs[0].enoughData").value(false));
	}

	@Test
	void textWithNoPairsHasNone() throws Exception {
		check("こんにちは").andExpect(status().isOk()).andExpect(jsonPath("$.pairs", hasSize(0)));
	}

	@Test
	void rejectsTooLongTextWithoutCallingTheParser() throws Exception {
		mvc.perform(post("/v1/check").contentType(MediaType.APPLICATION_JSON)
			.content("{\"text\":\"" + "あ".repeat(ParserClient.MAX_TEXT_LENGTH + 1) + "\"}"))
			.andExpect(status().isBadRequest());
		verifyNoInteractions(parser);
	}

	@Test
	void rejectsMissingText() throws Exception {
		mvc.perform(post("/v1/check").contentType(MediaType.APPLICATION_JSON).content("{}"))
			.andExpect(status().isBadRequest());
	}

	@Test
	void parserFailureIsServiceUnavailable() throws Exception {
		given(parser.parse(anyString())).willThrow(new ParserUnavailableException("down", null));
		mvc.perform(post("/v1/check").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"泳ぎを学ぶ\"}"))
			.andExpect(status().isServiceUnavailable())
			.andExpect(jsonPath("$.status").value(503));
	}

	@Test
	void suggestReturnsCollocationsWhetherOrNotThePairIsSeen() throws Exception {
		mvc.perform(get("/v1/suggest").param("noun", "泳ぎ").param("particle", "を").param("verb", "覚える"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.suggestions[*].verb", contains("教える")))
			.andExpect(jsonPath("$.suggestions[0].freq").value(3))
			.andExpect(jsonPath("$.suggestions[0].logdice").value(6.45));
	}

	@Test
	void suggestReturnsNothingForANounSeenOnce() throws Exception {
		mvc.perform(get("/v1/suggest").param("noun", "抽選").param("particle", "で").param("verb", "勝つ"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.suggestions", hasSize(0)));
	}

	@Test
	void suggestRejectsAnOutOfRangeLimit() throws Exception {
		mvc.perform(get("/v1/suggest").param("noun", "泳ぎ")
			.param("particle", "を")
			.param("verb", "学ぶ")
			.param("limit", "0")).andExpect(status().isBadRequest());
	}

	@Test
	void examplesFilterByRegister() throws Exception {
		mvc.perform(get("/v1/examples").param("noun", "泳ぎ")
			.param("particle", "を")
			.param("verb", "覚える")
			.param("register", "conv"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.examples", hasSize(2)))
			.andExpect(jsonPath("$.examples[0].sentence").value("泳ぎを覚えた。"))
			.andExpect(jsonPath("$.examples[0].source").value("tatoeba:1"))
			.andExpect(jsonPath("$.examples[0].register").value("conv"))
			.andExpect(jsonPath("$.examples[0].start").value(0))
			.andExpect(jsonPath("$.examples[0].end").value(5));
	}

	@Test
	void examplesRejectAnUnknownRegister() throws Exception {
		mvc.perform(get("/v1/examples").param("noun", "泳ぎ")
			.param("particle", "を")
			.param("verb", "覚える")
			.param("register", "formal")).andExpect(status().isBadRequest());
	}

	@Test
	void examplesRequireTheWholePair() throws Exception {
		mvc.perform(get("/v1/examples").param("noun", "泳ぎ").param("particle", "を"))
			.andExpect(status().isBadRequest());
	}

	@Test
	void servesTheOpenApiSpec() throws Exception {
		mvc.perform(get("/v3/api-docs"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.paths['/v1/check'].post").exists())
			.andExpect(jsonPath("$.paths['/v1/suggest'].get").exists())
			.andExpect(jsonPath("$.paths['/v1/examples'].get.parameters[?(@.name == 'register')].schema.enum[*]",
					containsInAnyOrder("written", "conv")))
			.andExpect(jsonPath("$.components.schemas.CheckedPair.required", hasItems("start", "logdice", "suggestions")))
			.andExpect(jsonPath("$.components.schemas.CheckedPair.properties.logdice.type", hasItems("number", "null")))
			.andExpect(jsonPath("$.components.schemas.ProblemDetail.required").doesNotExist());
	}

}
