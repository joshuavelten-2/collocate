package com.collocate.collocation.scoring;

import java.util.List;

import org.springframework.stereotype.Component;

import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.corpus.Suggestion;

/**
 * Decides whether a pair is flagged.
 * <ol>
 * <li>A noun the corpus has seen in fewer than {@code minNounFreq} pairs is not judged.</li>
 * <li>A pair seen at least {@code minPairFreq} times is natural.</li>
 * <li>Otherwise the pair is flagged if there is something to suggest instead, and not
 * judged if there isn't: with no reliable alternative, the corpus can't say the learner's
 * choice is worse.</li>
 * </ol>
 * Milestone 7 may add a logDice gap to the best suggestion, once the corpus is large
 * enough for logDice to be stable.
 */
@Component
public class FlagRule {

	private final ScoringProperties properties;

	/**
	 * @param properties The thresholds.
	 */
	public FlagRule(ScoringProperties properties) {
		this.properties = properties;
	}

	/**
	 * Whether a pair's verdict depends on its suggestions, so they must be looked up first.
	 *
	 * @param stats The pair's corpus counts.
	 * @return {@code true} if {@link #judge} needs the pair's suggestions.
	 */
	public boolean needsSuggestions(PairStats stats) {
		return knowsNoun(stats) && stats.freq() < properties.minPairFreq();
	}

	/**
	 * Decide a pair's verdict.
	 *
	 * @param stats       The pair's corpus counts.
	 * @param suggestions Its suggestions, filtered by {@code minSuggestionFreq}; may be
	 *                    empty when {@link #needsSuggestions} is {@code false}.
	 * @return The verdict.
	 */
	public Verdict judge(PairStats stats, List<Suggestion> suggestions) {
		if (!knowsNoun(stats)) {
			return Verdict.NOT_ENOUGH_DATA;
		}
		if (stats.freq() >= properties.minPairFreq()) {
			return Verdict.NATURAL;
		}
		return suggestions.isEmpty() ? Verdict.NOT_ENOUGH_DATA : Verdict.FLAGGED;
	}

	/**
	 * Whether the corpus knows the pair's noun well enough to suggest anything for it.
	 *
	 * @param stats The pair's corpus counts.
	 * @return {@code true} if the noun is in at least {@code minNounFreq} pairs.
	 */
	public boolean knowsNoun(PairStats stats) {
		return stats.nounFreq() >= properties.minNounFreq();
	}

}
