package com.collocate.collocation.corpus;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.jdbc.Sql;

import com.collocate.collocation.TestcontainersConfiguration;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Sql("/fixture-corpus.sql")
class CorpusRepositoryTest {

	@Autowired
	private CorpusRepository corpus;

	@Test
	void looksUpPairsInInputOrderIncludingUnseenOnes() {
		var seen = new PairKey("泳ぎ", "を", "覚える");
		var unseen = new PairKey("泳ぎ", "を", "学ぶ");
		var unknownNoun = new PairKey("𠮷野", "が", "学ぶ");

		assertThat(corpus.lookUp(List.of(unseen, seen, unknownNoun, seen))).containsExactly(
				new PairStats(unseen, 33, 0, null), new PairStats(seen, 33, 2, 7.39),
				new PairStats(unknownNoun, 0, 0, null), new PairStats(seen, 33, 2, 7.39));
	}

	@Test
	void looksUpNothing() {
		assertThat(corpus.lookUp(List.of())).isEmpty();
	}

	@Test
	void suggestsSameParticleOtherVerbsAboveMinFreqByLogDice() {
		assertThat(corpus.suggestions(new PairKey("泳ぎ", "を", "学ぶ"), 2, 10))
			.containsExactly(new Suggestion("を", "覚える", 2, 7.39), new Suggestion("を", "教える", 3, 6.45));
	}

	@Test
	void suggestsSameVerbOtherParticles() {
		assertThat(corpus.suggestions(new PairKey("妻", "を", "会う"), 2, 10))
			.containsExactly(new Suggestion("に", "会う", 3, 5.00), new Suggestion("と", "会う", 2, 4.01));
	}

	@Test
	void neverSuggestsThePairItself() {
		assertThat(corpus.suggestions(new PairKey("泳ぎ", "を", "覚える"), 2, 10))
			.containsExactly(new Suggestion("を", "教える", 3, 6.45));
	}

	@Test
	void limitsSuggestions() {
		assertThat(corpus.suggestions(new PairKey("泳ぎ", "を", "学ぶ"), 1, 2))
			.containsExactly(new Suggestion("を", "こわい", 1, 10.54), new Suggestion("を", "覚える", 2, 7.39));
	}

	@Test
	void findsExamplesFilteredByRegister() {
		var key = new PairKey("泳ぎ", "を", "覚える");

		assertThat(corpus.examples(key, null, 10)).hasSize(3);
		assertThat(corpus.examples(key, Register.WRITTEN, 10))
			.containsExactly(new Example("彼は川で泳ぎを覚えた。", "wikipedia:3", Register.WRITTEN, 4, 9));
		assertThat(corpus.examples(key, Register.CONVERSATIONAL, 1))
			.containsExactly(new Example("泳ぎを覚えた。", "tatoeba:1", Register.CONVERSATIONAL, 0, 5));
	}

	@Test
	void unseenPairHasNoExamples() {
		assertThat(corpus.examples(new PairKey("泳ぎ", "を", "学ぶ"), null, 10)).isEmpty();
	}

}
