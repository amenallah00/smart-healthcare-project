package tn.smarthealthcare.telemetry.service;

import io.grpc.stub.ServerCallStreamObserver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.telemetry.grpc.EmergencyAlert;
import tn.smarthealthcare.telemetry.grpc.Severity;

import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/** Diffuse chaque alerte a tous les abonnes (server-streaming) et garde un historique recent. */
@Component
public class AlertBroker {

    private static final Logger log = LoggerFactory.getLogger(AlertBroker.class);
    private static final int HISTORY_SIZE = 200;

    /** Un abonne = un flux gRPC ouvert. StreamObserver n'est pas thread-safe : envoi synchronise. */
    public static final class Subscriber {
        private final ServerCallStreamObserver<EmergencyAlert> out;
        private final Severity min;
        private final String id;

        Subscriber(String id, ServerCallStreamObserver<EmergencyAlert> out, Severity min) {
            this.id = id; this.out = out; this.min = min;
        }

        synchronized boolean send(EmergencyAlert a) {
            if (out.isCancelled()) return false;
            if (a.getSeverity().getNumber() < min.getNumber()) return true;
            try {
                out.onNext(a);
                return true;
            } catch (RuntimeException e) {
                return false;
            }
        }
    }

    private final Set<Subscriber> subscribers = ConcurrentHashMap.newKeySet();
    private final Deque<EmergencyAlert> history = new ConcurrentLinkedDeque<>();
    private final Map<String, Long> lastRaised = new ConcurrentHashMap<>();
    private final long cooldownMs;

    public AlertBroker(@Value("${telemetry.alert-cooldown-seconds:30}") long cooldownSeconds) {
        this.cooldownMs = cooldownSeconds * 1000;
    }

    public Subscriber register(String subscriberId, ServerCallStreamObserver<EmergencyAlert> out, Severity min) {
        Subscriber s = new Subscriber(subscriberId, out, min == Severity.UNRECOGNIZED ? Severity.SEVERITY_UNSPECIFIED : min);
        subscribers.add(s);
        log.info("Abonne connecte : {} (min={}) - total={}", subscriberId, s.min, subscribers.size());
        return s;
    }

    public void unregister(Subscriber s) {
        subscribers.remove(s);
        log.info("Abonne deconnecte : {} - total={}", s.id, subscribers.size());
    }

    /** @return true si l'alerte a ete publiee, false si elle est supprimee par le delai anti-doublon. */
    public boolean publish(EmergencyAlert alert) {
        String key = alert.getPatientId() + "|" + alert.getType();
        long now = System.currentTimeMillis();
        Long last = lastRaised.get(key);
        if (last != null && now - last < cooldownMs) return false;
        lastRaised.put(key, now);

        history.addFirst(alert);
        while (history.size() > HISTORY_SIZE) history.pollLast();

        log.warn("ALERTE {} {} patient={} : {}", alert.getSeverity(), alert.getType(), alert.getPatientId(), alert.getMessage());
        subscribers.removeIf(s -> !s.send(alert));
        return true;
    }

    public List<EmergencyAlert> recent(String patientId, int limit) {
        int max = limit <= 0 ? 20 : Math.min(limit, HISTORY_SIZE);
        List<EmergencyAlert> out = new ArrayList<>();
        for (EmergencyAlert a : history) {
            if (patientId == null || patientId.isBlank() || a.getPatientId().equals(patientId)) out.add(a);
            if (out.size() >= max) break;
        }
        return out;
    }

    public int subscriberCount() { return subscribers.size(); }
}
