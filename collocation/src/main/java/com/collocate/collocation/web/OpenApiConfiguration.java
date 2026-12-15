package com.collocate.collocation.web;

import java.util.ArrayList;
import java.util.Set;

import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

/**
 * Describes the public API in the OpenAPI spec served at {@code /v3/api-docs}, which the
 * Swagger UI at {@code /swagger-ui.html} renders. The web app's API client is generated
 * from the same spec ({@code ui/shared/openapi.json}).
 */
@Configuration(proxyBeanMethods = false)
class OpenApiConfiguration {

	/** Schemas that come from Spring rather than this API's records; left as they are. */
	private static final Set<String> FOREIGN_SCHEMAS = Set.of("ProblemDetail");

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

	/**
	 * Marks every property of the API's records as required. The records always serialize
	 * every field (a missing value is an explicit {@code null}, declared in the field's
	 * type), so clients generated from the spec need not treat fields as optional.
	 *
	 * @return The customizer.
	 */
	@Bean
	OpenApiCustomizer requireRecordFields() {
		return openApi -> openApi.getComponents().getSchemas().forEach((name, schema) -> {
			if (!FOREIGN_SCHEMAS.contains(name) && schema.getProperties() != null) {
				schema.setRequired(new ArrayList<>(schema.getProperties().keySet()));
			}
		});
	}

}
