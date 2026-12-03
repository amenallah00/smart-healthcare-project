package tn.smarthealthcare.orchestrator.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "orchestrator")
public record OrchestratorProperties(
        String insuranceUrl,
        String portalUrl,
        String dashboardUrl,
        String telemetryHost,
        int telemetryPort,
        String telemetryHttpUrl,
        String notificationsUrl,
        String teleconsultUrl,
        String triageUrl,
        String minSeverity,
        String urgentActCode) {
}
