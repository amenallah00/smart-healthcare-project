package tn.smarthealthcare.portal.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI portalOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Portail Patient & Rendez-vous - API REST")
                .version("1.0.0")
                .description("Gestion des profils patients, des creneaux, des rendez-vous (CRUD), des ordonnances et des interventions d'urgence (ambulance)."));
    }
}
