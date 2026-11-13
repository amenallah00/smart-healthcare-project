package tn.smarthealthcare.orchestrator.clients;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;

import java.util.Map;

/** Client du service REST (patient-portal-service). */
@Component
public class PortalRestClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {};

    private final RestClient rest;

    public PortalRestClient(OrchestratorProperties props) {
        this.rest = HttpClients.create(props.portalUrl(), 5000);
    }

    /** POST /api/rendez-vous/urgence */
    public Map<String, Object> reserverUrgence(String patientId, String motif, String gravite) {
        return rest.post().uri("/api/rendez-vous/urgence")
                .body(Map.of("patientId", patientId, "motif", motif, "gravite", gravite))
                .retrieve().body(MAP);
    }

    /** POST /api/ambulances/dispatch */
    public Map<String, Object> envoyerAmbulance(String patientId, String motif) {
        return rest.post().uri("/api/ambulances/dispatch")
                .body(Map.of("patientId", patientId, "motif", motif))
                .retrieve().body(MAP);
    }

    public boolean isUp() {
        try {
            Map<String, Object> h = rest.get().uri("/actuator/health").retrieve().body(MAP);
            return h != null && "UP".equals(h.get("status"));
        } catch (Exception e) {
            return false;
        }
    }
}
