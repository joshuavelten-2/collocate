package com.collocate.collocation.explain;

/**
 * Writes a draft explanation from a prompt. The only part of explaining that talks to an
 * LLM, so the provider can change (or a fake stand in for tests) without touching the
 * evidence gathering or the grounding check around it.
 */
public interface ExplanationModel {

	/**
	 * Write a draft.
	 *
	 * @param instructions The fixed rules every explanation follows.
	 * @param request      The evidence for this pair and, on a retry, what was wrong with
	 *                     the last draft.
	 * @return The draft, not yet checked.
	 * @throws ExplainUnavailableException If the model can't be reached or declines.
	 */
	ModelAnswer write(String instructions, String request);

}
