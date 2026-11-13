package tn.smarthealthcare.orchestrator.model;

/** Alerte medicale recue (via gRPC) ou declenchee manuellement. */
public record AlertEvent(
        String alertId,
        String patientId,
        String type,
        /** MODERATE, HIGH ou CRITICAL */
        String severity,
        String message,
        double measuredValue,
        String unit,
        long timestampMs,
        Vitals vitals) {

    /** Constantes vitales au moment de l'alerte (0 = non mesuree). */
    public record Vitals(int heartRate, int spo2, double temperature, int systolic, int diastolic, boolean fallDetected) {}

    public boolean isCritical() { return "CRITICAL".equals(severity); }
}
