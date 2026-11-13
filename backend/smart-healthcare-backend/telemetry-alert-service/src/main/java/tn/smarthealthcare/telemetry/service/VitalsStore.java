package tn.smarthealthcare.telemetry.service;

import org.springframework.stereotype.Component;
import tn.smarthealthcare.telemetry.grpc.VitalSigns;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Derniere mesure connue par patient (en memoire). */
@Component
public class VitalsStore {
    private final Map<String, VitalSigns> last = new ConcurrentHashMap<>();

    public void put(VitalSigns v) { last.put(v.getPatientId(), v); }

    public Optional<VitalSigns> get(String patientId) { return Optional.ofNullable(last.get(patientId)); }
}
