package com.collocate.collocation.scoring;

/**
 * What the flag rule decided about one pair.
 */
public enum Verdict {

	/** Common enough in the corpus; not highlighted. */
	NATURAL,

	/** Rare or unseen, and the corpus has better collocations for the noun. */
	FLAGGED,

	/** The corpus knows too little about the noun to judge the pair either way. */
	NOT_ENOUGH_DATA

}
