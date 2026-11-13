package tn.smarthealthcare.orchestrator.clients;

import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import io.grpc.StatusRuntimeException;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
import tn.smarthealthcare.telemetry.grpc.*;
import tn.smarthealthcare.orchestrator.model.AlertEvent;
import tn.smarthealthcare.orchestrator.workflow.EmergencyWorkflowService;

import java.util.Iterator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Client gRPC du service de telemetrie.
 * ETAPE 1 du workflow : s'abonne au flux d'alertes (server-streaming) et declenche le workflow a chaque alerte recue.
 */
@Component
public class TelemetryClient {

    private static final Logger log = LoggerFactory.getLogger(TelemetryClient.class);

    private final OrchestratorProperties props;
    private final EmergencyWorkflowService workflow;

    private ManagedChannel channel;
    private TelemetryServiceGrpc.TelemetryServiceBlockingStub blocking;
    private final ExecutorService workers = Executors.newFixedThreadPool(4);
    private volatile boolean running = true;
    private volatile boolean subscribed = false;
    private Thread subscriberThread;

    public TelemetryClient(OrchestratorProperties props, EmergencyWorkflowService workflow) {
        this.props = props;
        this.workflow = workflow;
    }

    @PostConstruct
    void start() {
        channel = ManagedChannelBuilder.forAddress(props.telemetryHost(), props.telemetryPort()).usePlaintext().build();
        blocking = TelemetryServiceGrpc.newBlockingStub(channel);
        subscriberThread = new Thread(this::subscribeLoop, "grpc-alert-subscriber");
        subscriberThread.setDaemon(true);
        subscriberThread.start();
    }

    @PreDestroy
    void stop() throws InterruptedException {
        running = false;
        workers.shutdownNow();
        if (channel != null) channel.shutdownNow().awaitTermination(3, TimeUnit.SECONDS);
    }

    /** Boucle d'abonnement avec reconnexion automatique. */
    private void subscribeLoop() {
        Severity min = Severity.valueOf("SEVERITY_" + props.minSeverity());
        while (running) {
            try {
                SubscribeRequest req = SubscribeRequest.newBuilder()
                        .setSubscriberId("alert-orchestrator").setMinSeverity(min).build();
                Iterator<EmergencyAlert> it = blocking.subscribeAlerts(req);
                subscribed = true;
                log.info("Abonne au flux d'alertes gRPC ({}:{}), severite minimale {}", props.telemetryHost(), props.telemetryPort(), min);
                while (running && it.hasNext()) {
                    AlertEvent event = toEvent(it.next());
                    log.warn("Alerte gRPC recue : {} {} patient={}", event.severity(), event.type(), event.patientId());
                    workers.submit(() -> {
                        try {
                            workflow.run(event);
                        } catch (Exception e) {
                            log.error("Workflow en erreur", e);
                        }
                    });
                }
            } catch (StatusRuntimeException e) {
                if (running) log.warn("Flux d'alertes indisponible ({}), nouvelle tentative dans 3 s", e.getStatus().getCode());
            } catch (RuntimeException e) {
                if (running) log.warn("Erreur flux d'alertes : {}", e.toString());
            }
            subscribed = false;
            sleep(3000);
        }
    }

    public boolean isSubscribed() { return subscribed; }

    /** Derniere mesure connue (unary). */
    public Optional<AlertEvent.Vitals> lastVitals(String patientId) {
        try {
            VitalSigns v = blocking.withDeadlineAfter(3, TimeUnit.SECONDS)
                    .getLastVitals(PatientRef.newBuilder().setPatientId(patientId).build());
            return Optional.of(toVitals(v));
        } catch (StatusRuntimeException e) {
            return Optional.empty();
        }
    }

    /** Historique recent des alertes (unary). */
    public List<AlertEvent> recentAlerts(String patientId, int limit) {
        RecentAlertsResponse r = blocking.withDeadlineAfter(3, TimeUnit.SECONDS).getRecentAlerts(
                RecentAlertsRequest.newBuilder().setPatientId(patientId == null ? "" : patientId).setLimit(limit).build());
        return r.getAlertsList().stream().map(TelemetryClient::toEvent).toList();
    }

    // ------------------------------------------------------------------
    static AlertEvent toEvent(EmergencyAlert a) {
        return new AlertEvent(a.getAlertId(), a.getPatientId(), a.getType(),
                a.getSeverity().name().replace("SEVERITY_", ""), a.getMessage(), a.getMeasuredValue(), a.getUnit(),
                a.getTimestampMs(), a.hasSnapshot() ? toVitals(a.getSnapshot()) : null);
    }

    static AlertEvent.Vitals toVitals(VitalSigns v) {
        return new AlertEvent.Vitals(v.getHeartRate(), v.getSpo2(), v.getTemperature(), v.getSystolic(),
                v.getDiastolic(), v.getFallDetected());
    }

    private static void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
