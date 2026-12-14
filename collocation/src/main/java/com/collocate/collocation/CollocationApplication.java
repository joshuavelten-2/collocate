package com.collocate.collocation;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class CollocationApplication {

	public static void main(String[] args) {
		SpringApplication.run(CollocationApplication.class, args);
	}

}
