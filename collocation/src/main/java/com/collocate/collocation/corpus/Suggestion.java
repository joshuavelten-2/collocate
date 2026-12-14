package com.collocate.collocation.corpus;

/**
 * A collocation offered in place of a pair. It keeps the pair's noun, so only the
 * particle and verb are given.
 *
 * @param particle The case particle, e.g. を.
 * @param verb     Dictionary form of the verb or adjective, e.g. 覚える.
 * @param freq     Occurrences of the collocation in the corpus.
 * @param logdice  Its logDice score.
 */
public record Suggestion(String particle, String verb, int freq, double logdice) {
}
