package tn.smarthealthcare.orchestrator.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.smarthealthcare.orchestrator.clients.*;
import tn.smarthealthcare.orchestrator.model.AlertEvent;
import tn.smarthealthcare.orchestrator.model.ManualAlertRequest;
import tn.smarthealthcare.orchestrator.model.WorkflowExecution;
import tn.smarthealthcare.orchestrator.workflow.EmergencyWorkflowService;
import tn.smarthealthcare.orchestrator.workflow.WorkflowEventPublisher;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * API de l'orchestrateur. Elle joue aussi le role de passerelle gRPC -> HTTP :
 * un navigateur ne peut pas parler gRPC directement, le client web passe donc par ici (via l'API Gateway).
 */
@RestController
@RequestMapping("/workflow")
public class WorkflowController {

    private final EmergencyWorkflowService workflow;
    private final WorkflowEventPublisher events;
    private final TelemetryClient telemetry;
    private final InsuranceSoapClient soap;
    private final PortalRestClient rest;
    private final DashboardGraphQlClient graphql;

    public WorkflowController(EmergencyWorkflowService workflow, WorkflowEventPublisher events, TelemetryClient telemetry,
                              InsuranceSoapClient soap, PortalRestClient rest, DashboardGraphQlClient graphql) {
        this.workflow = workflow;
        this.events = events;
        this.telemetry = telemetry;
        this.soap = soap;
        this.rest = rest;
        this.graphql = graphql;
    }

    /** Declenche le workflow manuellement (demo) et retourne la trace complete d'execution. */
    @PostMapping("/emergency")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkflowExecution trigger(@Valid @RequestBody ManualAlertRequest r) {
        AlertEvent alert = new AlertEvent(UUID.randomUUID().toString(), r.patientId(), r.type(), r.severity(),
                r.message() == null ? "Alerte declenchee manuellement" : r.message(),
                r.measuredValue() == null ? 0 : r.measuredValue(), r.unit() == null ? "" : r.unit(),
                System.currentTimeMillis(), null);
        return workflow.run(alert);
    }

    @GetMapping("/executions")
    public List<WorkflowExecution> executions() { return workflow.executions(); }

    @GetMapping("/executions/{id}")
    public WorkflowExecution execution(@PathVariable String id) {
        return workflow.execution(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Execution introuvable"));
    }

    /** Flux Server-Sent Events : evenements "alert" et "workflow". */
    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() { return events.subscribe(); }

    // ---------------- passerelle telemetrie (gRPC unary) ----------------
    @GetMapping("/telemetry/{patientId}/latest")
    public AlertEvent.Vitals latest(@PathVariable String patientId) {
        return telemetry.lastVitals(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucune mesure pour " + patientId));
    }

    @GetMapping("/telemetry/alerts")
    public List<AlertEvent> alerts(@RequestParam(required = false) String patientId,
                                   @RequestParam(defaultValue = "20") int limit) {
        try {
            return telemetry.recentAlerts(patientId, limit);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Service de telemetrie indisponible");
        }
    }

    /** Etat de chaque microservice (pour le tableau de supervision du client web). */
    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("soap-insurance", soap.isUp() ? "UP" : "DOWN");
        out.put("rest-portal", rest.isUp() ? "UP" : "DOWN");
        out.put("graphql-dashboard", graphql.isUp() ? "UP" : "DOWN");
        out.put("grpc-telemetry", telemetry.isSubscribed() ? "UP" : "DOWN");
        return out;
    }
}
