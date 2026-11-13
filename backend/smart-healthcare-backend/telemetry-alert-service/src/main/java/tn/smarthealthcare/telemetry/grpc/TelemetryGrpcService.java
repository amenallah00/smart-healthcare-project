package tn.smarthealthcare.telemetry.grpc;

import io.grpc.Status;
import io.grpc.stub.ServerCallStreamObserver;
import io.grpc.stub.StreamObserver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.telemetry.service.AlertBroker;
import tn.smarthealthcare.telemetry.service.ThresholdEvaluator;
import tn.smarthealthcare.telemetry.service.VitalsStore;

import java.util.List;

/** Implementation du service gRPC defini dans telemetry.proto. */
@Component
public class TelemetryGrpcService extends TelemetryServiceGrpc.TelemetryServiceImplBase {

    private static final Logger log = LoggerFactory.getLogger(TelemetryGrpcService.class);

    private final ThresholdEvaluator evaluator;
    private final AlertBroker broker;
    private final VitalsStore store;

    public TelemetryGrpcService(ThresholdEvaluator evaluator, AlertBroker broker, VitalsStore store) {
        this.evaluator = evaluator;
        this.broker = broker;
        this.store = store;
    }

    /** Streaming bidirectionnel : une mesure en entree -> un accuse en sortie (+ alertes diffusees aux abonnes). */
    @Override
    public StreamObserver<VitalSigns> streamVitals(StreamObserver<VitalAck> responseObserver) {
        return new StreamObserver<>() {
            @Override
            public void onNext(VitalSigns v) {
                if (v.getPatientId().isBlank()) {
                    responseObserver.onError(Status.INVALID_ARGUMENT.withDescription("patient_id obligatoire").asRuntimeException());
                    return;
                }
                store.put(v);
                List<EmergencyAlert> detected = evaluator.evaluate(v);

                Severity worst = Severity.SEVERITY_UNSPECIFIED;
                String worstType = "OK";
                boolean raised = false;
                for (EmergencyAlert a : detected) {
                    if (broker.publish(a)) raised = true;
                    if (a.getSeverity().getNumber() > worst.getNumber()) {
                        worst = a.getSeverity();
                        worstType = a.getType();
                    }
                }
                responseObserver.onNext(VitalAck.newBuilder()
                        .setPatientId(v.getPatientId())
                        .setTimestampMs(System.currentTimeMillis())
                        .setAlertRaised(raised)
                        .setSeverity(worst)
                        .setStatus(worstType)
                        .build());
            }

            @Override
            public void onError(Throwable t) {
                log.warn("Flux capteur interrompu : {}", t.getMessage());
            }

            @Override
            public void onCompleted() {
                responseObserver.onCompleted();
            }
        };
    }

    /** Server-streaming : le flux reste ouvert tant que l'abonne ne se deconnecte pas. */
    @Override
    public void subscribeAlerts(SubscribeRequest request, StreamObserver<EmergencyAlert> responseObserver) {
        ServerCallStreamObserver<EmergencyAlert> out = (ServerCallStreamObserver<EmergencyAlert>) responseObserver;
        String id = request.getSubscriberId().isBlank() ? "anonymous" : request.getSubscriberId();
        AlertBroker.Subscriber sub = broker.register(id, out, request.getMinSeverity());
        out.setOnCancelHandler(() -> broker.unregister(sub));
    }

    @Override
    public void getLastVitals(PatientRef request, StreamObserver<VitalSigns> responseObserver) {
        store.get(request.getPatientId()).ifPresentOrElse(
                v -> {
                    responseObserver.onNext(v);
                    responseObserver.onCompleted();
                },
                () -> responseObserver.onError(Status.NOT_FOUND
                        .withDescription("Aucune mesure pour " + request.getPatientId()).asRuntimeException()));
    }

    @Override
    public void getRecentAlerts(RecentAlertsRequest request, StreamObserver<RecentAlertsResponse> responseObserver) {
        responseObserver.onNext(RecentAlertsResponse.newBuilder()
                .addAllAlerts(broker.recent(request.getPatientId(), request.getLimit())).build());
        responseObserver.onCompleted();
    }
}
