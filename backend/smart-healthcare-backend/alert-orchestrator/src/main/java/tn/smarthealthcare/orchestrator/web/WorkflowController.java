package tn.smarthealthcare.orchestrator.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.smarthealthcare.orchestrator.clients.*;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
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
    private final tn.smarthealthcare.orchestrator.notifications.NotificationService notificationService;
    private final RestClient telemetryHttp;
    private final RestClient notificationsHttp;
    private final RestClient teleconsultHttp;
    private final TriageRestClient triageClient;

    public WorkflowController(EmergencyWorkflowService workflow, WorkflowEventPublisher events, TelemetryClient telemetry,
                              InsuranceSoapClient soap, PortalRestClient rest, DashboardGraphQlClient graphql,
                              TriageRestClient triageClient,
                              tn.smarthealthcare.orchestrator.notifications.NotificationService notificationService,
                              OrchestratorProperties props) {
        this.workflow = workflow;
        this.events = events;
        this.telemetry = telemetry;
        this.soap = soap;
        this.rest = rest;
        this.graphql = graphql;
        this.triageClient = triageClient;
        this.notificationService = notificationService;
        this.telemetryHttp = HttpClients.create(props.telemetryHttpUrl(), 4000);
        this.notificationsHttp = HttpClients.create(props.notificationsUrl(), 3000);
        this.teleconsultHttp = HttpClients.create(props.teleconsultUrl(), 3000);
    }

    /** Liste l'historique des notifications multi-canaux émises. */
    @GetMapping("/notifications")
    public List<tn.smarthealthcare.orchestrator.notifications.NotificationService.NotificationRecord> getNotifications() {
        return notificationService.getHistory();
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

    public record AcknowledgeRequest(String status, String doctorName, String medicalNotes) {}

    /** Acquitter ou clôturer une alerte avec compte-rendu médical. */
    @PostMapping("/executions/{id}/acknowledge")
    public WorkflowExecution acknowledge(@PathVariable String id, @RequestBody AcknowledgeRequest req) {
        WorkflowExecution ex = workflow.execution(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Execution introuvable"));
        ex.setAcknowledgementStatus(req.status() != null && !req.status().isBlank() ? req.status() : "IN_PROGRESS");
        ex.setAcknowledgedBy(req.doctorName() != null && !req.doctorName().isBlank() ? req.doctorName() : "Médecin de garde");
        ex.setAcknowledgedAt(java.time.Instant.now());
        if (req.medicalNotes() != null) {
            ex.setMedicalNotes(req.medicalNotes());
        }
        events.publish("workflow", ex);
        return ex;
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
        out.put("notifications", checkHttp(notificationsHttp) ? "UP" : "DOWN");
        out.put("teleconsultation", checkHttp(teleconsultHttp) ? "UP" : "DOWN");
        out.put("clinical-triage", triageClient.isUp() ? "UP" : "DOWN");
        return out;
    }

    private boolean checkHttp(RestClient client) {
        try {
            client.get().uri("/actuator/health").retrieve().toBodilessEntity();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public record AlertThresholds(int hrHigh, int hrCritical, int spo2High, int spo2Critical, double tempHigh, int sysHigh) {}
    private volatile AlertThresholds thresholds = new AlertThresholds(120, 150, 90, 85, 39.5, 180);

    @GetMapping("/thresholds")
    public AlertThresholds getThresholds() {
        try {
            AlertThresholds remote = telemetryHttp.get().uri("/api/thresholds").retrieve().body(AlertThresholds.class);
            if (remote != null) this.thresholds = remote;
        } catch (Exception ignored) {}
        return thresholds;
    }

    @PutMapping("/thresholds")
    public AlertThresholds updateThresholds(@RequestBody AlertThresholds next) {
        this.thresholds = next;
        try {
            AlertThresholds remote = telemetryHttp.put().uri("/api/thresholds").body(next).retrieve().body(AlertThresholds.class);
            if (remote != null) this.thresholds = remote;
        } catch (Exception ignored) {}
        return this.thresholds;
    }

    @GetMapping("/metrics")
    public Map<String, Object> metrics() {
        List<WorkflowExecution> list = workflow.executions();
        long total = list.size();
        long completed = list.stream().filter(e -> "COMPLETED".equals(e.getStatus())).count();
        long partial = list.stream().filter(e -> "PARTIAL".equals(e.getStatus())).count();
        long failed = list.stream().filter(e -> "FAILED".equals(e.getStatus())).count();
        double successRate = total > 0 ? Math.round((completed * 1000.0) / total) / 10.0 : 100.0;

        Map<String, Double> avgLatencyByProto = new LinkedHashMap<>();
        for (String proto : List.of("gRPC", "SOAP", "REST", "GraphQL")) {
            double avg = list.stream()
                    .flatMap(e -> e.getSteps().stream())
                    .filter(s -> proto.equals(s.getProtocol()))
                    .mapToLong(s -> s.getDurationMs())
                    .average()
                    .orElse(0.0);
            avgLatencyByProto.put(proto, Math.round(avg * 10.0) / 10.0);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalExecutions", total);
        out.put("completedCount", completed);
        out.put("partialCount", partial);
        out.put("failedCount", failed);
        out.put("successRatePct", successRate);
        out.put("avgLatencyMs", avgLatencyByProto);
        out.put("services", health());
        return out;
    }
}
