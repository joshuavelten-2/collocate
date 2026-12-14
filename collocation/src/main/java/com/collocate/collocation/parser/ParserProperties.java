package com.collocate.collocation.parser;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Where the parser service is and how long to wait for it.
 *
 * @param baseUrl        Base URL of the parser service, e.g. {@code http://localhost:8000}.
 * @param connectTimeout Longest wait to open a connection.
 * @param readTimeout    Longest wait for a response once connected.
 */
@ConfigurationProperties("collocate.parser")
public record ParserProperties(String baseUrl, Duration connectTimeout, Duration readTimeout) {
}
