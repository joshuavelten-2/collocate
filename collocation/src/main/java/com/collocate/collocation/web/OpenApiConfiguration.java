package com.collocate.collocation.web;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

/**
 * Describes the public API in the OpenAPI spec served at {@code /v3/api-docs}, which the
 * Swagger UI at {@code /swagger-ui.html} renders. The web app's API client is generated
 * from the same spec (milestone 5).
 */
@Configuration(proxyBeanMethods = false)
class OpenApiConfiguration {

	/**
	 * @return The spec's title and description.
	 */
	@Bean
	OpenAPI collocationOpenApi() {
		return new OpenAPI().info(new Info().title("Collocation service")
			.version("v1")
			.description("""
					Checks the noun + particle + verb pairs in Japanese text against corpus counts. \
					Offsets (start/end) count UTF-16 code units, as JavaScript and Java do."""));
	}

}
