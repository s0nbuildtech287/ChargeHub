package com.chargehub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ChargeHubApplication {
    public static void main(String[] args) {
        SpringApplication.run(ChargeHubApplication.class, args);
    }
}
