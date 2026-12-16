package com.collocate.collocation.explain;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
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
 * {@code POST /v1/explain} against a real Postgres with the fixture corpus and a fake
 * model.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/fixture-corpus.sql")
class ExplainApiTest {

	private static final ModelAnswer GROUNDED = new ModelAnswer(
			"Natives write 泳ぎを覚える, as in [2]; 泳ぎを学ぶ is not in the corpus.", List.of(2));

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private LanguageModel model;

	@Autowired
	private ExplainService service;

	@BeforeEach
	void clearCache() {
		service.clearCache();
	}

	private ResultActions explain(String noun, String particle, String verb, String toParticle, String toVerb)
			throws Exception {
		return mvc.perform(post("/v1/explain").contentType(MediaType.APPLICATION_JSON).content("""
				{"noun":"%s","particle":"%s","verb":"%s","suggestion":{"particle":"%s","verb":"%s"}}
				""".formatted(noun, particle, verb, toParticle, toVerb)));
	}

	@Test
	void explainsFromTheCorpusEvidence() throws Exception {
		given(model.answer(any(), eq(ModelAnswer.class))).willReturn(GROUNDED);

		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isOk())
			.andExpect(jsonPath("$.text").value(GROUNDED.explanation()))
			.andExpect(jsonPath("$.examples[*].number", contains(2)))
			.andExpect(jsonPath("$.examples[0].ofLearnersPair").value(false))
			.andExpect(jsonPath("$.examples[0].example.sentence").value("子どもの頃に泳ぎを覚えた。"));

		// The model saw the counts and the numbered examples.
		verify(model).answer(argThat(prompt -> prompt.instructions().equals(ExplanationPrompt.INSTRUCTIONS)
				&& prompt.request().contains("泳ぎを覚える (noun 泳ぎ, particle を, verb 覚える). It is in the corpus 2 times.")
				&& prompt.request().contains("[2] 子どもの頃に泳ぎを覚えた。")), eq(ModelAnswer.class));
	}

	@Test
	void retriesOnceTellingTheModelWhatWasWrong() throws Exception {
		given(model.answer(any(), eq(ModelAnswer.class)))
			.willReturn(new ModelAnswer("Use 習得する [1].", List.of(1)), GROUNDED);

		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isOk())
			.andExpect(jsonPath("$.text").value(GROUNDED.explanation()));

		verify(model).answer(argThat(prompt -> prompt.request().contains("Japanese that is not in the evidence: 習得する")),
				eq(ModelAnswer.class));
	}

	@Test
	void givesUpWhenNoDraftIsGrounded() throws Exception {
		given(model.answer(any(), eq(ModelAnswer.class))).willReturn(new ModelAnswer("Use 習得する [1].", List.of(1)));

		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isBadGateway())
			.andExpect(jsonPath("$.detail", containsString("corpus evidence")));
		verify(model, times(2)).answer(any(), eq(ModelAnswer.class));
	}

	@Test
	void writesEachExplanationOnce() throws Exception {
		given(model.answer(any(), eq(ModelAnswer.class))).willReturn(GROUNDED);

		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isOk());
		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isOk());

		verify(model, times(1)).answer(any(), eq(ModelAnswer.class));
	}

	@Test
	void refusesASuggestionTheCorpusWouldNotMake() throws Exception {
		// 泳ぎを習う is seen once: too rare to suggest, so too rare to explain.
		explain("泳ぎ", "を", "学ぶ", "を", "習う").andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.detail").value("泳ぎを習う is not a collocation in the corpus"));
		verifyNoInteractions(model);
	}

	@Test
	void rejectsAMissingWord() throws Exception {
		mvc.perform(post("/v1/explain").contentType(MediaType.APPLICATION_JSON)
			.content("{\"noun\":\"泳ぎ\",\"particle\":\"を\",\"verb\":\"学ぶ\"}")).andExpect(status().isBadRequest());
		explain("泳ぎ", "を", "", "を", "覚える").andExpect(status().isBadRequest());
		verifyNoInteractions(model);
	}

	@Test
	void answers503WhenTheModelIsUnavailable() throws Exception {
		given(model.answer(any(), eq(ModelAnswer.class)))
			.willThrow(new LanguageModelUnavailableException("down", null));

		explain("泳ぎ", "を", "学ぶ", "を", "覚える").andExpect(status().isServiceUnavailable());
	}

}
