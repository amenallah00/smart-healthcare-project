package tn.smarthealthcare.orchestrator.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Declenchement manuel du workflow (demonstration depuis le client web). */
public record ManualAlertRequest(
        @NotBlank String patientId,
        @NotBlank String type,
        @NotBlank @Pattern(regexp = "MODERATE|HIGH|CRITICAL") String severity,
        String message,
        Double measuredValue,
        String unit) {
}
