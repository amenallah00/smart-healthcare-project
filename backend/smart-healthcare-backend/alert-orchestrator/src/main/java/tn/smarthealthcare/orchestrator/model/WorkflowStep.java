package tn.smarthealthcare.orchestrator.model;

import lombok.Data;

import java.util.LinkedHashMap;
import java.util.Map;

/** Une etape du processus metier (avec le protocole utilise). */
@Data
public class WorkflowStep {
    /** RUNNING, SUCCESS, FAILED ou SKIPPED */
    private String status = "RUNNING";
    private final String name;
    /** gRPC, SOAP, REST ou GraphQL */
    private final String protocol;
    private String detail;
    private long durationMs;
    private Map<String, Object> data = new LinkedHashMap<>();
}
