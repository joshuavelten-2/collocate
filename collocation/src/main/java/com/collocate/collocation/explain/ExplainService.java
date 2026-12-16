package com.collocate.collocation.explain;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.collocate.collocation.corpus.CorpusRepository;
import com.collocate.collocation.corpus.Example;
import com.collocate.collocation.corpus.PairKey;
import com.collocate.collocation.corpus.PairStats;
import com.collocate.collocation.scoring.ScoringProperties;

/**
 * Explains a suggestion: the corpus decides, the LLM explains. Gathers the evidence from
 * the corpus, has the model draft an explanation of it, and shows the draft only if the
 * grounding check passes; a failed draft is retried once with the problems named.
 * Explanations depend only on the two pairs, so each is written once and cached.
 */
@Service
public class ExplainService {

	private static final Logger log = LoggerFactory.getLogger(ExplainService.class);

	private final CorpusRepository corpus;

	private final ExplanationModel model;

	private final ExplainProperties properties;

	private final ScoringProperties scoring;

	// Held until restart. A new corpus build changes the evidence, so it needs a restart
	// (or, once builds carry ids, a key that includes the build).
	private final Map<List<PairKey>, Explanation> cache;

	/**
	 * @param corpus     Reads the live corpus build.
	 * @param model      Writes the drafts.
	 * @param properties Examples per pair, attempts, cache size.
	 * @param scoring    For how often a collocation must be seen to be suggested.
	 */
	public ExplainService(CorpusRepository corpus, ExplanationModel model, ExplainProperties properties,
			ScoringProperties scoring) {
		this.corpus = corpus;
		this.model = model;
		this.properties = properties;
		this.scoring = scoring;
		this.cache = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
			@Override
			protected boolean removeEldestEntry(Map.Entry<List<PairKey>, Explanation> eldest) {
				return size() > properties.cacheSize();
			}
		});
	}

	/**
	 * Explain why natives write a suggestion instead of the learner's pair.
	 *
	 * @param learners   The learner's pair.
	 * @param suggestion The collocation suggested instead; it keeps the noun.
	 * @return The explanation, with the examples it cites.
	 * @throws NotExplainableException        If the suggestion isn't a collocation the corpus
	 *                                        would suggest for this pair.
	 * @throws ExplainUnavailableException    If the model can't be reached.
	 * @throws UngroundedExplanationException If every draft failed the grounding check.
	 */
	public Explanation explain(PairKey learners, PairKey suggestion) {
		if (!learners.noun().equals(suggestion.noun())) {
			throw new NotExplainableException("The suggestion must keep the pair's noun");
		}
		if (learners.equals(suggestion)) {
			throw new NotExplainableException("The suggestion is the pair itself");
		}
		List<PairKey> key = List.of(learners, suggestion);
		Explanation cached = cache.get(key);
		if (cached != null) {
			return cached;
		}
		Evidence evidence = gather(learners, suggestion);
		Explanation explanation = write(evidence);
		cache.put(key, explanation);
		return explanation;
	}

	/**
	 * Forget every cached explanation, e.g. after a new corpus build changes the evidence.
	 */
	public void clearCache() {
		cache.clear();
	}

	private Evidence gather(PairKey learners, PairKey suggestion) {
		List<PairStats> stats = corpus.lookUp(List.of(learners, suggestion));
		PairStats suggestionStats = stats.get(1);
		// Only explain what the corpus would suggest, so the endpoint can't be used to get
		// an LLM to write about arbitrary text.
		if (suggestionStats.freq() < scoring.minSuggestionFreq()) {
			throw new NotExplainableException(
					ExplanationPrompt.pairText(suggestion) + " is not a collocation in the corpus");
		}
		List<Evidence.NumberedExample> examples = new ArrayList<>();
		for (Example e : corpus.examples(suggestion, null, properties.examplesPerPair())) {
			examples.add(new Evidence.NumberedExample(examples.size() + 1, false, e));
		}
		for (Example e : corpus.examples(learners, null, properties.examplesPerPair())) {
			examples.add(new Evidence.NumberedExample(examples.size() + 1, true, e));
		}
		return new Evidence(stats.get(0), suggestionStats, examples);
	}

	private Explanation write(Evidence evidence) {
		List<String> problems = List.of();
		for (int attempt = 1; attempt <= properties.maxAttempts(); attempt++) {
			ModelAnswer answer = model.write(ExplanationPrompt.INSTRUCTIONS,
					ExplanationPrompt.request(evidence, problems));
			problems = GroundingCheck.problems(answer, evidence);
			if (problems.isEmpty()) {
				return new Explanation(answer.explanation().strip(), cited(answer, evidence));
			}
			log.info("Draft {} of {} rejected: {}", attempt, properties.maxAttempts(), problems);
		}
		throw new UngroundedExplanationException(problems);
	}

	private static List<Evidence.NumberedExample> cited(ModelAnswer answer, Evidence evidence) {
		Set<Integer> numbers = new HashSet<>(answer.citedExamples());
		return evidence.examples().stream().filter(e -> numbers.contains(e.number())).toList();
	}

}
