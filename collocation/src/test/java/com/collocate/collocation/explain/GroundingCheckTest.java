package com.collocate.collocation.explain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.corpus.Register;

class GroundingCheckTest {

	private static final Evidence EVIDENCE = new Evidence(
			new PairStats(new PairKey("泳ぎ", "を", "学ぶ"), 33, 0, null),
			new PairStats(new PairKey("泳ぎ", "を", "覚える"), 33, 2, 7.39),
			List.of(new Evidence.NumberedExample(1, false,
					new Example("子どもの頃に泳ぎを覚えた。", "tatoeba:2", Register.CONVERSATIONAL, 6, 11)),
					new Evidence.NumberedExample(2, false,
							new Example("彼は川で泳ぎを覚えた。", "wikipedia:3", Register.WRITTEN, 4, 9))));

	private static List<String> problems(String text, Integer... cited) {
		return GroundingCheck.problems(new ModelAnswer(text, List.of(cited)), EVIDENCE);
	}

	@Test
	void acceptsJapaneseFromThePairsAndExamples() {
		assertThat(problems("Natives say 泳ぎを覚える, as in 子どもの頃に泳ぎを覚えた [1]; 泳ぎを学ぶ is not in the corpus.", 1))
			.isEmpty();
	}

	@Test
	void acceptsSingleCharactersSuchAsParticles() {
		assertThat(problems("The particle を stays; only the verb changes, as in [1] and [2].", 1, 2)).isEmpty();
	}

	@Test
	void rejectsJapaneseNotInTheEvidence() {
		assertThat(problems("Use 習得する for skills [1].", 1))
			.containsExactly("it writes Japanese that is not in the evidence: 習得する");
	}

	@Test
	void rejectsACitationOfAnExampleThatWasNotGiven() {
		assertThat(problems("See [1] and [7].", 1, 7)).containsExactly("it cites [7], which is not one of the examples");
	}

	@Test
	void rejectsCitationsThatDoNotMatchTheList() {
		assertThat(problems("See [1].", 1, 2)).hasSize(1).first().asString().startsWith("citedExamples");
	}

	@Test
	void rejectsAnExplanationThatCitesNothingWhenExamplesExist() {
		assertThat(problems("Natives prefer the other verb.")).containsExactly("it cites no example, though examples were given");
	}

	@Test
	void rejectsAnEmptyExplanation() {
		assertThat(problems("  ")).containsExactly("the explanation is empty");
	}

}
