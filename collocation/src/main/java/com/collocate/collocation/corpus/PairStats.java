package com.collocate.collocation.corpus;

/**
 * What the live corpus build knows about one pair.
 *
 * @param key      The pair looked up.
 * @param nounFreq Number of pairs the noun appears in; 0 if the corpus has never seen it.
 * @param freq     Occurrences of the pair; 0 if unseen.
 * @param logdice  The pair's logDice score, or {@code null} if unseen.
 */
public record PairStats(PairKey key, int nounFreq, int freq, Double logdice) {
}
