package com.collocate.collocation.scoring;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.corpus.Suggestion;

class FlagRuleTest {

	private static final PairKey KEY = new PairKey("泳ぎ", "を", "学ぶ");

	private static final List<Suggestion> SOME = List.of(new Suggestion("を", "覚える", 2, 7.39));

	private final FlagRule rule = new FlagRule(new ScoringProperties(2, 1, 2, 5));

	@Test
	void unseenPairWithSuggestionsIsFlagged() {
		var stats = new PairStats(KEY, 33, 0, null);
		assertThat(rule.needsSuggestions(stats)).isTrue();
		assertThat(rule.judge(stats, SOME)).isEqualTo(Verdict.FLAGGED);
	}

	@Test
	void unseenPairWithoutSuggestionsIsNotJudged() {
		var stats = new PairStats(KEY, 33, 0, null);
		assertThat(rule.judge(stats, List.of())).isEqualTo(Verdict.NOT_ENOUGH_DATA);
	}

	@Test
	void seenPairIsNatural() {
		var stats = new PairStats(KEY, 33, 1, 6.99);
		assertThat(rule.needsSuggestions(stats)).isFalse();
		assertThat(rule.judge(stats, List.of())).isEqualTo(Verdict.NATURAL);
	}

	@Test
	void nounSeenOnceIsNotJudged() {
		var stats = new PairStats(KEY, 1, 0, null);
		assertThat(rule.knowsNoun(stats)).isFalse();
		assertThat(rule.needsSuggestions(stats)).isFalse();
		assertThat(rule.judge(stats, SOME)).isEqualTo(Verdict.NOT_ENOUGH_DATA);
	}

	@Test
	void nounSeenTwiceIsJudged() {
		var stats = new PairStats(KEY, 2, 0, null);
		assertThat(rule.judge(stats, SOME)).isEqualTo(Verdict.FLAGGED);
	}

	@Test
	void rarePairIsFlaggedWhenMinPairFreqIsRaised() {
		var strict = new FlagRule(new ScoringProperties(2, 2, 2, 5));
		var stats = new PairStats(KEY, 33, 1, 6.99);
		assertThat(strict.needsSuggestions(stats)).isTrue();
		assertThat(strict.judge(stats, SOME)).isEqualTo(Verdict.FLAGGED);
	}

}
