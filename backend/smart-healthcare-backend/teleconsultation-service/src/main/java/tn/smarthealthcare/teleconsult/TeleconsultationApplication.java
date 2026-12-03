package tn.smarthealthcare.teleconsult;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TeleconsultationApplication {
    public static void main(String[] args) {
        SpringApplication.run(TeleconsultationApplication.class, args);
    }
}
