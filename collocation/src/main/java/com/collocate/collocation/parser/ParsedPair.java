package com.collocate.collocation.parser;

/**
 * One pair the parser service found in a text.
 *
 * @param noun     Dictionary form of the noun, e.g. 泳ぎ.
 * @param particle The case particle, e.g. を.
 * @param verb     Dictionary form of the verb or adjective, e.g. 学ぶ.
 * @param start    Start of the pair in the text, in UTF-16 code units (ADR-0003).
 * @param end      End of the pair (exclusive), in UTF-16 code units.
 */
public record ParsedPair(String noun, String particle, String verb, int start, int end) {
}
