package com.collocate.collocation.corpus;

/**
 * A pair by its dictionary forms: what a corpus lookup is keyed on.
 *
 * @param noun     Dictionary form of the noun, e.g. 泳ぎ.
 * @param particle The case particle, e.g. を.
 * @param verb     Dictionary form of the verb or adjective, e.g. 覚える.
 */
public record PairKey(String noun, String particle, String verb) {
}
