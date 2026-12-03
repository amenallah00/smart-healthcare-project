package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.smarthealthcare.portal.entities.ConsultationMessage;
import tn.smarthealthcare.portal.repositories.ConsultationMessageRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/rendez-vous/{rendezVousId}")
@RequiredArgsConstructor
@Tag(name = "Téléconsultation", description = "Messagerie temps réel et signalisation WebRTC médecin-patient")
public class ConsultationController {

    private final ConsultationMessageRepository repo;
    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public record MessageRequest(String senderName, String senderRole, String content) {}

    @GetMapping("/messages")
    @Operation(summary = "Lister les messages d'un rendez-vous")
    public List<ConsultationMessage> list(@PathVariable Long rendezVousId) {
        return repo.findByRendezVousIdOrderBySentAtAsc(rendezVousId);
    }

    @PostMapping("/messages")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Envoyer un message dans la téléconsultation")
    public ConsultationMessage send(@PathVariable Long rendezVousId, @RequestBody MessageRequest req) {
        String content = req.content() != null ? req.content().trim() : "";
        ConsultationMessage msg = ConsultationMessage.builder()
                .rendezVousId(rendezVousId)
                .senderName(req.senderName() != null && !req.senderName().isBlank() ? req.senderName() : "Utilisateur")
                .senderRole(req.senderRole() != null && !req.senderRole().isBlank() ? req.senderRole() : "ROLE_PATIENT")
                .content(content)
                .sentAt(LocalDateTime.now())
                .build();
        ConsultationMessage saved = repo.save(msg);
        broadcast(rendezVousId, "message", saved);
        return saved;
    }

    @PostMapping("/signal")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Relayer un signal WebRTC / Visio (join, offer, answer, ice, hangup)")
    public Map<String, Object> signal(@PathVariable Long rendezVousId, @RequestBody Map<String, Object> payload) {
        broadcast(rendezVousId, "signal", payload);
        return Map.of("status", "relayed");
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Flux SSE temps réel des messages et signaux visio")
    public SseEmitter stream(@PathVariable Long rendezVousId) {
        SseEmitter emitter = new SseEmitter(0L);
        List<SseEmitter> list = emitters.computeIfAbsent(rendezVousId, k -> new CopyOnWriteArrayList<>());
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
