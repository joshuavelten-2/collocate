package com.collocate.collocation.explain;

import java.util.List;

/**
 * Every draft failed the grounding check, so no explanation is shown.
 */
public class UngroundedExplanationException extends RuntimeException {

	/**
	 * @param problems What was wrong with the last draft.
	 */
	public UngroundedExplanationException(List<String> problems) {
		super("Explanation failed the grounding check: " + String.join("; ", problems));
	}

}
