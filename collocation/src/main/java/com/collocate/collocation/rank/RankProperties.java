package com.collocate.collocation.rank;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Limits of ranking suggestions by meaning.
 *
 * @param maxSentenceLength Longest sentence accepted, in UTF-16 units.
 * @param cacheSize         Rankings kept in memory, one per sentence and pair.
 */
@ConfigurationProperties("collocate.rank")
public record RankProperties(int maxSentenceLength, int cacheSize) {
}
