package com.collocate.collocation.parser;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Builds the {@link ParserClient} from {@link ParserProperties}.
 */
@Configuration(proxyBeanMethods = false)
class ParserConfiguration {

	/**
	 * @param builder    Boot's preconfigured client builder.
	 * @param properties Parser URL and timeouts.
	 * @return A client for the parser service.
	 */
	@Bean
	ParserClient parserClient(RestClient.Builder builder, ParserProperties properties) {
		var requestFactory = new SimpleClientHttpRequestFactory();
		requestFactory.setConnectTimeout(properties.connectTimeout());
		requestFactory.setReadTimeout(properties.readTimeout());
		return new ParserClient(builder.baseUrl(properties.baseUrl()).requestFactory(requestFactory).build());
	}

}
