package tn.smarthealthcare.orchestrator.clients;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
import tn.smarthealthcare.orchestrator.model.AlertEvent;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class TriageRestClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {};
    private final RestClient rest;

    public TriageRestClient(OrchestratorProperties props) {
        this.rest = HttpClients.create(props.triageUrl(), 4000);
    }

    public Map<String, Object> evaluate(AlertEvent alert) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("patientId", alert.patientId());
        body.put("alertType", alert.type());
        if (alert.vitals() != null) {
            AlertEvent.Vitals v = alert.vitals();
            if (v.heartRate() > 0) body.put("heartRate", v.heartRate());
            if (v.spo2() > 0) body.put("spo2", v.spo2());
            if (v.temperature() > 0) body.put("temperature", v.temperature());
            if (v.systolic() > 0) body.put("systolic", v.systolic());
            body.put("fallDetected", v.fallDetected());
        } else {
            if ("CRISE_CARDIAQUE".equals(alert.type())) body.put("heartRate", (int) alert.measuredValue());
            else if ("DETRESSE_RESPIRATOIRE".equals(alert.type())) body.put("spo2", (int) alert.measuredValue());
            else if ("CRISE_HYPERTENSIVE".equals(alert.type())) body.put("systolic", (int) alert.measuredValue());
            else if ("CHUTE".equals(alert.type())) body.put("fallDetected", true);
        }
        return rest.post().uri("/api/triage/evaluate").body(body).retrieve().body(MAP);
    }

    public boolean isUp() {
        try {
            rest.get().uri("/actuator/health").retrieve().toBodilessEntity();
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
