package com.collocate.collocation.rank;

import static org.hamcrest.Matchers.contains;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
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
import com.collocate.collocation.llm.LanguageModel;
import com.collocate.collocation.llm.LanguageModelUnavailableException;

/**
 * {@code POST /v1/rank} against a real Postgres with the fixture corpus and a fake model.
 * In the fixture, 泳ぎを学ぶ gets 覚える (logDice 7.39) then 教える (6.45).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/fixture-corpus.sql")
class RankApiTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private LanguageModel model;

	@Autowired
	private RankService service;

	@BeforeEach
	void clearCache() {
		service.clearCache();
	}

	private ResultActions rank(String sentence, String noun, String particle, String verb) throws Exception {
		return mvc.perform(post("/v1/rank").contentType(MediaType.APPLICATION_JSON).content("""
				{"sentence":"%s","noun":"%s","particle":"%s","verb":"%s"}
				""".formatted(sentence, noun, particle, verb)));
	}

	private void modelOrders(Integer... order) {
		given(model.answer(any(), eq(RankAnswer.class))).willReturn(new RankAnswer(List.of(order)));
	}

	@Test
	void ordersTheSuggestionsAsTheModelSays() throws Exception {
		modelOrders(2, 1);

		rank("泳ぎを学ぶのは難しい。", "泳ぎ", "を", "学ぶ").andExpect(status().isOk())
			.andExpect(jsonPath("$.suggestions[*].verb", contains("教える", "覚える")))
			.andExpect(jsonPath("$.byMeaning").value(true));

		// The model saw the sentence, the counts and an example of each candidate.
		verify(model).answer(argThat(prompt -> prompt.effort() == LanguageModel.Effort.LOW
				&& prompt.request().contains("<sentence>泳ぎを学ぶのは難しい。</sentence>")
				&& prompt.request().contains("1. 泳ぎを覚える: seen 2 times, logDice 7.39. Example: 泳ぎを覚えた。")
				&& prompt.request().contains("2. 泳ぎを教える: seen 3 times, logDice 6.45. No example.")),
				eq(RankAnswer.class));
	}

	@Test
	void keepsTheCorpusOrderWhenTheModelDropsOrInventsACandidate() throws Exception {
		modelOrders(1, 3);

		rank("泳ぎを学ぶのは難しい。", "泳ぎ", "を", "学ぶ").andExpect(status().isOk())
			.andExpect(jsonPath("$.suggestions[*].verb", contains("覚える", "教える")))
			.andExpect(jsonPath("$.byMeaning").value(false));
	}

	@Test
	void keepsTheCorpusOrderWhenTheModelIsUnavailable() throws Exception {
		given(model.answer(any(), eq(RankAnswer.class))).willThrow(new LanguageModelUnavailableException("down", null));

		rank("泳ぎを学ぶのは難しい。", "泳ぎ", "を", "学ぶ").andExpect(status().isOk())
			.andExpect(jsonPath("$.suggestions[*].verb", contains("覚える", "教える")))
			.andExpect(jsonPath("$.byMeaning").value(false));
	}

	@Test
	void ranksEachSentenceAndPairOnce() throws Exception {
		modelOrders(2, 1);

		rank("泳ぎを学ぶのは難しい。", "泳ぎ", "を", "学ぶ").andExpect(status().isOk());
		rank("泳ぎを学ぶのは難しい。", "泳ぎ", "を", "学ぶ").andExpect(status().isOk());

		verify(model, times(1)).answer(any(), eq(RankAnswer.class));
	}

	@Test
	void doesNotAskTheModelWithFewerThanTwoSuggestions() throws Exception {
		// The corpus barely knows 抽選, so it suggests nothing: there is nothing to order.
		rank("抽選を勝った。", "抽選", "を", "勝つ").andExpect(status().isOk())
			.andExpect(jsonPath("$.byMeaning").value(false));
		verifyNoInteractions(model);
	}

	@Test
	void rejectsAMissingOrLongSentence() throws Exception {
		rank("", "泳ぎ", "を", "学ぶ").andExpect(status().isBadRequest());
		rank("あ".repeat(201), "泳ぎ", "を", "学ぶ").andExpect(status().isBadRequest());
		verifyNoInteractions(model);
	}

	@Test
	void isOrderOfAcceptsOnlyAPermutation() {
		org.assertj.core.api.Assertions.assertThat(RankService.isOrderOf(List.of(2, 1, 3), 3)).isTrue();
		org.assertj.core.api.Assertions.assertThat(RankService.isOrderOf(List.of(1, 1, 3), 3)).isFalse();
		org.assertj.core.api.Assertions.assertThat(RankService.isOrderOf(List.of(1, 2), 3)).isFalse();
		org.assertj.core.api.Assertions.assertThat(RankService.isOrderOf(List.of(0, 1, 2), 3)).isFalse();
	}

}
