package com.collocate.collocation.rank;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.collocate.collocation.check.CollocationService;
import com.collocate.collocation.corpus.CorpusRepository;
import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.corpus.Suggestion;
import com.collocate.collocation.llm.BoundedCache;
import com.collocate.collocation.llm.LanguageModel;
import com.collocate.collocation.llm.LanguageModelUnavailableException;
import com.collocate.collocation.scoring.ScoringProperties;

/**
 * Orders a pair's suggestions by how well each fits the learner's sentence. The corpus
 * proposes; the LLM may only reorder: an answer that drops, adds or repeats a candidate
 * is ignored and the corpus's order (logDice) stands. Ranking never fails the card: if the
 * LLM is unavailable, the corpus's order is returned too.
 */
@Service
public class RankService {

	private static final Logger log = LoggerFactory.getLogger(RankService.class);

	private final CollocationService collocations;

	private final CorpusRepository corpus;

	private final LanguageModel model;

	private final ScoringProperties scoring;

	private final BoundedCache<List<Object>, Ranking> cache;

	/**
	 * @param collocations Proposes the suggestions, as {@code /v1/check} does.
	 * @param corpus       Counts and examples for the prompt.
	 * @param model        Orders the suggestions.
	 * @param scoring      How many suggestions a pair gets.
	 * @param properties   Cache size.
	 */
	public RankService(CollocationService collocations, CorpusRepository corpus, LanguageModel model,
			ScoringProperties scoring, RankProperties properties) {
		this.collocations = collocations;
		this.corpus = corpus;
		this.model = model;
		this.scoring = scoring;
		this.cache = new BoundedCache<>(properties.cacheSize());
	}

	/**
	 * Order a pair's suggestions for the sentence it was written in.
	 *
	 * @param sentence The learner's sentence containing the pair.
	 * @param pair     The pair.
	 * @return The same suggestions {@code /v1/check} gives, best for this sentence first.
	 */
	public Ranking rank(String sentence, PairKey pair) {
		List<Suggestion> candidates = collocations.suggest(pair, scoring.suggestionsPerPair());
		if (candidates.size() < 2) {
			return new Ranking(candidates, false);
		}
		List<Object> key = List.of(sentence, pair);
		Ranking cached = cache.get(key);
		if (cached != null) {
			return cached;
		}
		PairStats learners = corpus.lookUp(List.of(pair)).getFirst();
		List<Example> examples = new ArrayList<>();
		for (Suggestion s : candidates) {
			List<Example> found = corpus.examples(new PairKey(pair.noun(), s.particle(), s.verb()), null, 1);
			examples.add(found.isEmpty() ? null : found.getFirst());
		}

		RankAnswer answer;
		try {
			answer = model.answer(new LanguageModel.Prompt(RankPrompt.INSTRUCTIONS,
					RankPrompt.request(sentence, learners, candidates, examples), LanguageModel.Effort.LOW),
					RankAnswer.class);
		}
		catch (LanguageModelUnavailableException e) {
			log.warn("Ranking unavailable; keeping the corpus's order", e);
			return new Ranking(candidates, false);
		}
		if (!isOrderOf(answer.order(), candidates.size())) {
			log.warn("Ignoring an invalid order {} of {} candidates", answer.order(), candidates.size());
			return new Ranking(candidates, false);
		}
		Ranking ranking = new Ranking(answer.order().stream().map(n -> candidates.get(n - 1)).toList(), true);
		cache.put(key, ranking);
		return ranking;
	}

	/** Forget every cached ranking, e.g. after a new corpus build. */
	public void clearCache() {
		cache.clear();
	}

	/**
	 * @param order An order the model returned.
	 * @param size  The number of candidates.
	 * @return {@code true} if it has each of 1 to {@code size} exactly once.
	 */
	static boolean isOrderOf(List<Integer> order, int size) {
		return order != null && order.size() == size && order.stream().allMatch(n -> n != null && n >= 1 && n <= size)
				&& new HashSet<>(order).size() == size;
	}

}
