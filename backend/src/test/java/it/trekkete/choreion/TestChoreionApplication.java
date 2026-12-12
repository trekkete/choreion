package it.trekkete.choreion;

import org.springframework.boot.SpringApplication;

public class TestChoreionApplication {

	public static void main(String[] args) {
		SpringApplication.from(ChoreionApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
