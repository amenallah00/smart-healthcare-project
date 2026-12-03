package tn.smarthealthcare.teleconsult.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.smarthealthcare.teleconsult.entities.TeleconsultMessage;
import tn.smarthealthcare.teleconsult.entities.TeleconsultSession;
import tn.smarthealthcare.teleconsult.repositories.TeleconsultMessageRepository;
import tn.smarthealthcare.teleconsult.repositories.TeleconsultSessionRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/teleconsult")
@RequiredArgsConstructor
@Tag(name = "Téléconsultation", description = "Chat temps réel SSE, signalisation WebRTC et sessions Visio")
public class TeleconsultationController {

    private final TeleconsultMessageRepository messageRepo;
    private final TeleconsultSessionRepository sessionRepo;
    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public record MessageRequest(String senderName, String senderRole, String content) {}
    public record SessionRequest(String patientId, String startedBy) {}

    @GetMapping("/rooms/{rdvId}/messages")
    @Operation(summary = "Lister les messages d'une salle de téléconsultation")
    public List<TeleconsultMessage> listMessages(@PathVariable Long rdvId) {
        return messageRepo.findByRendezVousIdOrderBySentAtAsc(rdvId);
    }

    @PostMapping("/rooms/{rdvId}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Envoyer un message et le diffuser en direct via SSE")
    public TeleconsultMessage sendMessage(@PathVariable Long rdvId, @RequestBody MessageRequest req) {
        TeleconsultMessage msg = TeleconsultMessage.builder()
                .rendezVousId(rdvId)
                .senderName(req.senderName() != null && !req.senderName().isBlank() ? req.senderName() : "Utilisateur")
                .senderRole(req.senderRole() != null && !req.senderRole().isBlank() ? req.senderRole() : "ROLE_PATIENT")
                .content(req.content() != null ? req.content().trim() : "")
                .sentAt(LocalDateTime.now())
                .build();
        TeleconsultMessage saved = messageRepo.save(msg);
        broadcast(rdvId, "message", saved);
        return saved;
    }

    @PostMapping("/rooms/{rdvId}/signal")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Relayer un signal WebRTC (join, offer, answer, ice, hangup)")
    public Map<String, Object> relaySignal(@PathVariable Long rdvId, @RequestBody Map<String, Object> payload) {
        broadcast(rdvId, "signal", payload);
        return Map.of("status", "relayed");
    }

    @GetMapping(value = "/rooms/{rdvId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Flux SSE temps réel (chat + signalisation WebRTC)")
    public SseEmitter stream(@PathVariable Long rdvId) {
        SseEmitter emitter = new SseEmitter(0L);
        List<SseEmitter> list = emitters.computeIfAbsent(rdvId, k -> new CopyOnWriteArrayList<>());
        list.add(emitter);
        emitter.onCompletion(() -> list.remove(emitter));
        emitter.onTimeout(() -> list.remove(emitter));
        emitter.onError(e -> list.remove(emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (Exception ex) {
            list.remove(emitter);
        }
        return emitter;
    }

    @PostMapping("/rooms/{rdvId}/sessions/start")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Démarrer et tracer une session de visioconférence")
    public TeleconsultSession startSession(@PathVariable Long rdvId, @RequestBody(required = false) SessionRequest req) {
        return sessionRepo.findFirstByRendezVousIdAndStatusOrderByStartedAtDesc(rdvId, "ACTIVE")
                .orElseGet(() -> sessionRepo.save(TeleconsultSession.builder()
                        .rendezVousId(rdvId)
                        .roomCode("SHC-VISIO-" + rdvId)
                        .patientId(req != null ? req.patientId() : null)
                        .startedBy(req != null ? req.startedBy() : "Participant")
                        .status("ACTIVE")
                        .startedAt(LocalDateTime.now())
                        .build()));
    }

    @PostMapping("/rooms/{rdvId}/sessions/end")
    @Operation(summary = "Clôturer la session visio active et calculer sa durée")
    public TeleconsultSession endSession(@PathVariable Long rdvId) {
        return sessionRepo.findFirstByRendezVousIdAndStatusOrderByStartedAtDesc(rdvId, "ACTIVE")
                .map(s -> {
                    LocalDateTime now = LocalDateTime.now();
                    s.setEndedAt(now);
                    s.setStatus("ENDED");
                    s.setDurationSeconds(Math.max(1L, Duration.between(s.getStartedAt(), now).getSeconds()));
                    return sessionRepo.save(s);
                })
                .orElse(null);
    }

    @GetMapping("/sessions")
    @Operation(summary = "Lister l'historique des sessions de téléconsultation")
    public List<TeleconsultSession> sessions() {
        return sessionRepo.findTop50ByOrderByStartedAtDesc();
    }

    @Scheduled(fixedRate = 15000)
    void heartbeat() {
        for (List<SseEmitter> list : emitters.values()) {
            for (SseEmitter emitter : list) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (Exception ex) {
                    list.remove(emitter);
                }
            }
        }
    }

    private void broadcast(Long rdvId, String eventName, Object data) {
        List<SseEmitter> list = emitters.get(rdvId);
        if (list == null) return;
        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(data, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                list.remove(emitter);
            }
        }
    }
}
