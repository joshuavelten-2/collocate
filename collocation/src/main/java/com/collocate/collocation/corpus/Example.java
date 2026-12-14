package com.collocate.collocation.corpus;

/**
 * A real corpus sentence containing a pair.
 *
 * @param sentence The sentence.
 * @param source   Identifies the sentence for attribution, e.g. {@code tatoeba:12345}.
 * @param register The register of the corpus it came from.
 * @param start    Start of the pair in the sentence, in UTF-16 code units (ADR-0003).
 * @param end      End of the pair (exclusive), in UTF-16 code units.
 */
public record Example(String sentence, String source, Register register, int start, int end) {
}
