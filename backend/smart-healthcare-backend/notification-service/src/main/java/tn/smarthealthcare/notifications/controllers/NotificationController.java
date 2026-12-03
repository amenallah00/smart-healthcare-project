package tn.smarthealthcare.notifications.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.notifications.entities.NotificationRecord;
import tn.smarthealthcare.notifications.repositories.NotificationRepository;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Notifications", description = "Microservice de diffusion et d'historisation multi-canaux (SMS, Email, Webhook)")
public class NotificationController {

    private final NotificationRepository repo;

    public record CreateNotificationRequest(
            String externalId,
            String channel,
            String recipient,
            String subject,
            String content,
            String patientId,
            String severity,
            String category
    ) {}

    public record EmergencyDispatchRequest(
            String workflowId,
            String patientId,
            String type,
            String severity,
            String message,
            String workflowStatus
    ) {}

    @GetMapping
    @Operation(summary = "Lister l'historique des notifications")
    public List<NotificationRecord> list(
            @RequestParam(required = false) String patientId,
            @RequestParam(required = false) String channel,
            @RequestParam(required = false) Boolean unreadOnly) {
        List<NotificationRecord> base = (patientId != null && !patientId.isBlank())
                ? repo.findTop100ByPatientIdOrderByTimestampDesc(patientId)
                : repo.findTop100ByOrderByTimestampDesc();

        return base.stream()
                .filter(n -> channel == null || channel.isBlank() || channel.equalsIgnoreCase(n.getChannel()))
                .filter(n -> !Boolean.TRUE.equals(unreadOnly) || !n.isReadFlag())
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer et persister une notification")
    public NotificationRecord create(@RequestBody CreateNotificationRequest req) {
        if (req.externalId() != null && !req.externalId().isBlank()) {
            var existing = repo.findByExternalId(req.externalId());
            if (existing.isPresent()) return existing.get();
        }
        String extId = (req.externalId() != null && !req.externalId().isBlank())
                ? req.externalId()
                : "NOTIF-" + UUID.randomUUID().toString().substring(0, 8);

        NotificationRecord saved = repo.save(NotificationRecord.builder()
                .externalId(extId)
                .channel(req.channel() != null ? req.channel().toUpperCase() : "EMAIL")
                .recipient(req.recipient() != null ? req.recipient() : "patient@smarthealthcare.tn")
                .subject(req.subject() != null ? req.subject() : "Notification SmartHealthcare")
                .content(req.content() != null ? req.content() : "")
                .patientId(req.patientId())
                .severity(req.severity() != null ? req.severity() : "MODERATE")
                .category(req.category() != null ? req.category() : "SYSTEM")
                .status("SENT")
                .readFlag(false)
                .timestamp(LocalDateTime.now())
                .build());
        log.info("[NOTIFICATION {}] A: {} | Sujet: {}", saved.getChannel(), saved.getRecipient(), saved.getSubject());
        return saved;
    }

    @PostMapping("/emergency")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Diffuser les notifications multi-canaux pour une urgence")
    public List<NotificationRecord> dispatchEmergency(@RequestBody EmergencyDispatchRequest req) {
        String wf = req.workflowId() != null ? req.workflowId() : UUID.randomUUID().toString().substring(0, 8);
        String pat = req.patientId() != null ? req.patientId() : "PAT-001";
        String sev = req.severity() != null ? req.severity() : "HIGH";
        String type = req.type() != null ? req.type() : "ALERTE";
        String msg = req.message() != null ? req.message() : "Alerte médicale détectée";

        NotificationRecord sms = create(new CreateNotificationRequest(
                null, "SMS", "+216 71 000 112 (SAMU / Médecin de garde)",
                "Alerte Médicale " + sev,
                String.format("URGENT: Patient %s alerte %s [%s]. %s. Workflow ID: %s", pat, sev, type, msg, wf),
                pat, sev, "URGENCE"
        ));

        NotificationRecord email = create(new CreateNotificationRequest(
                null, "EMAIL", "dr.benali@hopital.tn, contact.famille@gmail.com",
                "Rapport d'urgence automatisé - Patient " + pat,
                String.format("Alerte critique détectée pour %s. Type: %s (%s). Détails: %s. Statut workflow: %s.",
                        pat, type, sev, msg, req.workflowStatus() != null ? req.workflowStatus() : "RUNNING"),
                pat, sev, "URGENCE"
        ));

        NotificationRecord webhook = create(new CreateNotificationRequest(
                null, "WEBHOOK", "https://api.hopital.tn/webhooks/urgences",
                "Dispatcher Central",
                String.format("{\"event\":\"CRITICAL_ALERT\",\"workflowId\":\"%s\",\"patientId\":\"%s\",\"severity\":\"%s\"}", wf, pat, sev),
                pat, sev, "URGENCE"
        ));

        return List.of(sms, email, webhook);
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Marquer une notification comme lue")
    public ResponseEntity<NotificationRecord> markRead(@PathVariable String id) {
        var opt = repo.findByExternalId(id);
        if (opt.isEmpty()) {
            try {
                opt = repo.findById(Long.parseLong(id));
            } catch (NumberFormatException ignored) {}
        }
        return opt.map(n -> {
            n.setReadFlag(true);
            return ResponseEntity.ok(repo.save(n));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/read-all")
    @Operation(summary = "Marquer toutes les notifications comme lues")
    public Map<String, Object> markAllRead(@RequestParam(required = false) String patientId) {
        List<NotificationRecord> list = (patientId != null && !patientId.isBlank())
                ? repo.findTop100ByPatientIdOrderByTimestampDesc(patientId)
                : repo.findTop100ByOrderByTimestampDesc();
        int updated = 0;
        for (NotificationRecord n : list) {
            if (!n.isReadFlag()) {
                n.setReadFlag(true);
                repo.save(n);
                updated++;
            }
        }
        return Map.of("updated", updated);
    }

    @GetMapping("/stats")
    @Operation(summary = "Statistiques par canal et notifications non lues")
    public Map<String, Object> stats() {
        List<NotificationRecord> all = repo.findTop100ByOrderByTimestampDesc();
        Map<String, Long> byChannel = new LinkedHashMap<>();
        byChannel.put("SMS", all.stream().filter(n -> "SMS".equals(n.getChannel())).count());
        byChannel.put("EMAIL", all.stream().filter(n -> "EMAIL".equals(n.getChannel())).count());
        byChannel.put("WEBHOOK", all.stream().filter(n -> "WEBHOOK".equals(n.getChannel())).count());
        long unread = all.stream().filter(n -> !n.isReadFlag()).count();
        return Map.of("total", all.size(), "unread", unread, "byChannel", byChannel);
    }
}
