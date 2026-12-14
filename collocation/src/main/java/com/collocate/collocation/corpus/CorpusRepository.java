package com.collocate.collocation.corpus;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Reads the live corpus build with plain SQL (ADR-0007). The pipeline swaps whole tables
 * in when it loads a build (ADR-0001), so every query sees one build or the next, never
 * a mix.
 */
@Repository
public class CorpusRepository {

	private static final String LOOK_UP = """
			SELECT i.noun, i.particle, i.verb, coalesce(n.freq, 0) AS noun_freq,
			       coalesce(p.freq, 0) AS freq, p.logdice
			FROM unnest(?::text[], ?::text[], ?::text[]) WITH ORDINALITY AS i(noun, particle, verb, ord)
			LEFT JOIN lemma n ON n.text = i.noun AND n.role = 'noun'
			LEFT JOIN lemma v ON v.text = i.verb AND v.role = 'verb'
			LEFT JOIN pair p ON p.noun_id = n.id AND p.particle = i.particle AND p.verb_id = v.id
			ORDER BY i.ord
			""";

	// Candidates keep the noun and share the particle (other verbs) or the verb (other
	// particles). Milestone 6 adds register to the ranking.
	private static final String SUGGEST = """
			SELECT p.particle, v.text AS verb, p.freq, p.logdice
			FROM pair p
			JOIN lemma n ON n.id = p.noun_id
			JOIN lemma v ON v.id = p.verb_id
			WHERE n.text = :noun AND n.role = 'noun'
			  AND (p.particle = :particle OR v.text = :verb)
			  AND NOT (p.particle = :particle AND v.text = :verb)
			  AND p.freq >= :minFreq
			ORDER BY p.logdice DESC, p.freq DESC, p.particle, v.text
			LIMIT :limit
			""";

	private static final String EXAMPLES = """
			SELECT e.sentence, e.source, e.register, e.start_offset, e.end_offset
			FROM example e
			JOIN pair p ON p.id = e.pair_id
			JOIN lemma n ON n.id = p.noun_id
			JOIN lemma v ON v.id = p.verb_id
			WHERE n.text = :noun AND n.role = 'noun'
			  AND p.particle = :particle
			  AND v.text = :verb AND v.role = 'verb'
			  AND (CAST(:register AS text) IS NULL OR e.register = :register)
			ORDER BY e.id
			LIMIT :limit
			""";

	private final JdbcClient jdbc;

	/**
	 * @param jdbc Client on the corpus database.
	 */
	public CorpusRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	/**
	 * Look up many pairs in one query.
	 *
	 * @param keys The pairs, in any order; duplicates allowed.
	 * @return One entry per key, in the order of {@code keys}.
	 */
	public List<PairStats> lookUp(List<PairKey> keys) {
		if (keys.isEmpty()) {
			return List.of();
		}
		return jdbc.sql(LOOK_UP)
			.param(keys.stream().map(PairKey::noun).toArray(String[]::new))
			.param(keys.stream().map(PairKey::particle).toArray(String[]::new))
			.param(keys.stream().map(PairKey::verb).toArray(String[]::new))
			.query((rs, row) -> new PairStats(
					new PairKey(rs.getString("noun"), rs.getString("particle"), rs.getString("verb")),
					rs.getInt("noun_freq"), rs.getInt("freq"), rs.getObject("logdice", Double.class)))
			.list();
	}

	/**
	 * Find the strongest collocations that could replace a pair.
	 *
	 * @param key     The pair to replace; it is never among the results.
	 * @param minFreq Fewest occurrences a collocation needs to be suggested.
	 * @param limit   Most suggestions to return.
	 * @return Collocations with the same noun that share the particle or the verb,
	 *         strongest (by logDice) first.
	 */
	public List<Suggestion> suggestions(PairKey key, int minFreq, int limit) {
		return jdbc.sql(SUGGEST)
			.param("noun", key.noun())
			.param("particle", key.particle())
			.param("verb", key.verb())
			.param("minFreq", minFreq)
			.param("limit", limit)
			.query((rs, row) -> new Suggestion(rs.getString("particle"), rs.getString("verb"), rs.getInt("freq"),
					rs.getDouble("logdice")))
			.list();
	}

	/**
	 * Find example sentences of a pair.
	 *
	 * @param key      The pair.
	 * @param register Only examples from this register, or {@code null} for any.
	 * @param limit    Most examples to return.
	 * @return The examples, in a stable order; empty if the pair is unseen.
	 */
	public List<Example> examples(PairKey key, Register register, int limit) {
		return jdbc.sql(EXAMPLES)
			.param("noun", key.noun())
			.param("particle", key.particle())
			.param("verb", key.verb())
			.param("register", register == null ? null : register.value())
			.param("limit", limit)
			.query((rs, row) -> new Example(rs.getString("sentence"), rs.getString("source"),
					Register.fromValue(rs.getString("register")), rs.getInt("start_offset"),
					rs.getInt("end_offset")))
			.list();
	}

}
