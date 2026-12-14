package com.collocate.collocation.check;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.collocate.collocation.corpus.CorpusRepository;
import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.corpus.Register;
import com.collocate.collocation.corpus.Suggestion;
import com.collocate.collocation.parser.ParsedPair;
import com.collocate.collocation.parser.ParserClient;
import com.collocate.collocation.scoring.FlagRule;
import com.collocate.collocation.scoring.ScoringProperties;
import com.collocate.collocation.scoring.Verdict;

/**
 * Checks, suggests and finds examples: the collocation service's domain logic.
 */
@Service
public class CollocationService {

	private final ParserClient parser;

	private final CorpusRepository corpus;

	private final FlagRule flagRule;

	private final ScoringProperties scoring;

	/**
	 * @param parser   Turns text into pairs.
	 * @param corpus   Reads the live corpus build.
	 * @param flagRule Decides which pairs are flagged.
	 * @param scoring  Thresholds, for the suggestions' minimum frequency and count.
	 */
	public CollocationService(ParserClient parser, CorpusRepository corpus, FlagRule flagRule,
			ScoringProperties scoring) {
		this.parser = parser;
		this.corpus = corpus;
		this.flagRule = flagRule;
		this.scoring = scoring;
	}

	/**
	 * Score every pair in a text against the corpus. Makes one parser call and one corpus
	 * lookup, plus one suggestion query per distinct pair that may be flagged.
	 *
	 * @param text Japanese text, at most {@link ParserClient#MAX_TEXT_LENGTH} UTF-16 units.
	 * @return Every pair in the text, in order of their nouns.
	 * @throws com.collocate.collocation.parser.ParserUnavailableException If parsing fails.
	 */
	public List<CheckedPair> check(String text) {
		List<ParsedPair> parsed = parser.parse(text);
		List<PairStats> stats = corpus
			.lookUp(parsed.stream().map(p -> new PairKey(p.noun(), p.particle(), p.verb())).toList());
		Map<PairKey, List<Suggestion>> suggestionsByKey = new HashMap<>();
		List<CheckedPair> checked = new ArrayList<>(parsed.size());
		for (int i = 0; i < parsed.size(); i++) {
			ParsedPair pair = parsed.get(i);
			PairStats pairStats = stats.get(i);
			List<Suggestion> suggestions = flagRule.needsSuggestions(pairStats)
					? suggestionsByKey.computeIfAbsent(pairStats.key(),
							key -> corpus.suggestions(key, scoring.minSuggestionFreq(), scoring.suggestionsPerPair()))
					: List.of();
			Verdict verdict = flagRule.judge(pairStats, suggestions);
			checked.add(new CheckedPair(pair.start(), pair.end(), pair.noun(), pair.particle(), pair.verb(),
					pairStats.freq(), pairStats.logdice(), verdict == Verdict.FLAGGED,
					verdict != Verdict.NOT_ENOUGH_DATA, verdict == Verdict.FLAGGED ? suggestions : List.of()));
		}
		return checked;
	}

	/**
	 * Find collocations that could replace a pair, whether or not it would be flagged.
	 *
	 * @param key   The pair.
	 * @param limit Most suggestions to return.
	 * @return Suggestions, strongest first; empty if the corpus knows too little about the
	 *         noun.
	 */
	public List<Suggestion> suggest(PairKey key, int limit) {
		if (!flagRule.knowsNoun(corpus.lookUp(List.of(key)).getFirst())) {
			return List.of();
		}
		return corpus.suggestions(key, scoring.minSuggestionFreq(), limit);
	}

	/**
	 * Find example sentences of a pair.
	 *
	 * @param key      The pair.
	 * @param register Only examples from this register, or {@code null} for any.
	 * @param limit    Most examples to return.
	 * @return The examples; empty if the pair is unseen.
	 */
	public List<Example> examples(PairKey key, Register register, int limit) {
		return corpus.examples(key, register, limit);
	}

}
