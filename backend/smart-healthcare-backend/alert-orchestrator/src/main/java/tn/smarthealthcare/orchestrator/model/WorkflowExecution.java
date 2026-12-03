package tn.smarthealthcare.orchestrator.model;

import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/** Trace complete d'une execution du workflow de prise en charge d'une alerte. */
@Data
public class WorkflowExecution {
    private final String id;
    private final Instant startedAt = Instant.now();
    private Instant finishedAt;
    /** RUNNING, COMPLETED, PARTIAL (une etape a echoue) ou FAILED */
    private String status = "RUNNING";
    private final AlertEvent alert;
    private final List<WorkflowStep> steps = new CopyOnWriteArrayList<>();
    /** Fiche d'intervention consolidee retournee par GraphQL. */
    private Map<String, Object> fiche;

    /** Acquittement medical : PENDING, IN_PROGRESS, CLOSED */
    private String acknowledgementStatus = "PENDING";
    private String acknowledgedBy;
    private Instant acknowledgedAt;
    private String medicalNotes;
}
