package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tn.smarthealthcare.portal.entities.RendezVous;
import tn.smarthealthcare.portal.repositories.PatientRepository;
import tn.smarthealthcare.portal.repositories.RendezVousRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppointmentReminderScheduler {

    private final RendezVousRepository rdvRepo;
    private final PatientRepository patientRepo;
    private final List<ReminderRecord> sentReminders = new CopyOnWriteArrayList<>();

    @Value("${NOTIFICATIONS_URL:http://localhost:8088}")
    private String notificationsUrl;

    public record ReminderRecord(
            String id,
            String patientId,
            String channel,
            String severity,
            String recipient,
            String subject,
            String content,
            String timestamp
    ) {}

    @Scheduled(fixedDelay = 60000, initialDelay = 5000)
    public void sendUpcomingReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime horizon = now.plusHours(24);
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm");

        for (RendezVous r : rdvRepo.findAll()) {
            if (!"PLANIFIE".equals(r.getStatut()) || r.isReminderSent() || r.getCreneau() == null) {
                continue;
            }
            LocalDateTime dt = r.getCreneau().getDateHeure();
            if (dt != null && dt.isAfter(now) && !dt.isAfter(horizon)) {
                String recipient = patientRepo.findById(r.getPatientId())
                        .map(p -> p.getEmail() != null ? p.getEmail() : p.getPrenom() + " " + p.getNom())
                        .orElse(r.getPatientId());

                ReminderRecord rec = new ReminderRecord(
                        "REM-" + r.getId(),
                        r.getPatientId(),
                        "EMAIL",
                        "MODERATE",
                        recipient,
                        "Rappel RDV dans moins de 24h",
                        "Bonjour, votre rendez-vous avec " + r.getCreneau().getMedecin()
                                + " (" + r.getCreneau().getSpecialite() + ") est prévu le " + dt.format(fmt) + ".",
                        LocalDateTime.now().toString()
                );
                sentReminders.add(0, rec);
                try {
                    RestClient.create(notificationsUrl).post().uri("/api/notifications")
                            .body(Map.of(
                                    "externalId", rec.id(),
                                    "channel", rec.channel(),
                                    "recipient", rec.recipient(),
                                    "subject", rec.subject(),
                                    "content", rec.content(),
                                    "patientId", rec.patientId(),
                                    "severity", rec.severity(),
                                    "category", "RAPPEL_RDV"
                            ))
                            .retrieve()
                            .toBodilessEntity();
                } catch (Exception ignored) {}
                r.setReminderSent(true);
                rdvRepo.save(r);
                log.info("Rappel 24h envoyé pour RDV #{} (patient {})", r.getId(), r.getPatientId());
            }
        }
    }

    public List<ReminderRecord> getReminders(String patientId) {
        if (patientId == null || patientId.isBlank()) {
            return sentReminders;
        }
        return sentReminders.stream().filter(r -> patientId.equals(r.patientId())).toList();
    }
}
