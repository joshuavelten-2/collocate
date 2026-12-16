package com.collocate.collocation.llm;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Keeps the most recently used LLM answers, so the same question is paid for once.
 * Held until restart.
 *
 * @param <K> The question.
 * @param <V> The answer.
 */
public class BoundedCache<K, V> {

	private final Map<K, V> entries;

	/**
	 * @param capacity Most answers kept; the least recently used goes first.
	 */
	public BoundedCache(int capacity) {
		this.entries = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
			@Override
			protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
				return size() > capacity;
			}
		});
	}

	/**
	 * @param key The question.
	 * @return The answer, or {@code null} if not kept.
	 */
	public V get(K key) {
		return entries.get(key);
	}

	/**
	 * @param key   The question.
	 * @param value The answer.
	 */
	public void put(K key, V value) {
		entries.put(key, value);
	}

	/** Forget everything, e.g. after a new corpus build changes the evidence. */
	public void clear() {
		entries.clear();
	}

}
