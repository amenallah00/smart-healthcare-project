package tn.smarthealthcare.orchestrator.notifications;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
import tn.smarthealthcare.orchestrator.model.AlertEvent;
import tn.smarthealthcare.orchestrator.model.WorkflowExecution;

import java.time.Instant;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final int MAX_HISTORY = 50;

    public record NotificationRecord(
            String id,
            String channel, // SMS, EMAIL, WEBHOOK
            String recipient,
            String subject,
            String content,
            String status, // SENT, SIMULATED
            Instant timestamp,
            String patientId,
            String severity
    ) {}

    private final Deque<NotificationRecord> notifications = new ConcurrentLinkedDeque<>();
    private final RestClient remoteClient;

    public NotificationService(OrchestratorProperties props) {
        this.remoteClient = HttpClients.create(props.notificationsUrl(), 4000);
    }

    public List<NotificationRecord> getHistory() {
        return List.copyOf(notifications);
    }

    public void notifyEmergency(WorkflowExecution execution) {
        AlertEvent alert = execution.getAlert();
        String patientId = alert.patientId();
        String severity = alert.severity();
        String type = alert.type();
        String message = alert.message();

        // Persistance centralisee dans notification-service (:8088)
        try {
            remoteClient.post().uri("/api/notifications/emergency")
                    .body(Map.of(
                            "workflowId", execution.getId(),
                            "patientId", patientId,
                            "type", type,
                            "severity", severity,
                            "message", message == null ? "" : message,
                            "workflowStatus", execution.getStatus()
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Relais vers notification-service indisponible ({}), journal local conserve", e.getMessage());
        }

        // 1. Notification SMS d'urgence au médecin de garde / SAMU
        String smsContent = String.format("URGENT: Patient %s alerte %s [%s]. %s. Workflow ID: %s",
                patientId, severity, type, message, execution.getId());
        sendNotification("SMS", "+216 71 000 112 (SAMU / Médecin de garde)", "Alerte Médicale Critique", smsContent, patientId, severity);

        // 2. Notification Email au médecin traitant et famille du patient
        String emailSubject = String.format("Rapport d'urgence automatisé - Patient %s", patientId);
        String emailBody = String.format(
                "Bonjour,\n\nUne alerte de télémétrie critique a été détectée pour le patient %s.\n" +
                "Type: %s (%s)\nDétails: %s\nStatut du workflow d'intervention: %s\n" +
                "Date: %s\n\nPlateforme Smart Healthcare SOC.",
                patientId, type, severity, message, execution.getStatus(), Instant.now()
        );
        sendNotification("EMAIL", "dr.benali@hopital.tn, contact.famille@gmail.com", emailSubject, emailBody, patientId, severity);

        // 3. Webhook (ex: simulateur de dispatching central / canal Discord / Slack d'urgence)
        String webhookPayload = String.format("{\"event\": \"CRITICAL_ALERT\", \"workflowId\": \"%s\", \"patientId\": \"%s\", \"severity\": \"%s\"}",
                execution.getId(), patientId, severity);
        sendNotification("WEBHOOK", "https://api.hopital.tn/webhooks/urgences", "Dispatcher Central", webhookPayload, patientId, severity);
    }

    private void sendNotification(String channel, String recipient, String subject, String content, String patientId, String severity) {
        NotificationRecord record = new NotificationRecord(
                UUID.randomUUID().toString().substring(0, 8),
                channel,
                recipient,
                subject,
                content,
                "SENT",
                Instant.now(),
                patientId,
                severity
        );

        notifications.addFirst(record);
        while (notifications.size() > MAX_HISTORY) {
            notifications.pollLast();
        }

        log.info("📢 [NOTIFICATION {}] A: {} | Sujet: {} | Statut: SENT", channel, recipient, subject);
    }
}
