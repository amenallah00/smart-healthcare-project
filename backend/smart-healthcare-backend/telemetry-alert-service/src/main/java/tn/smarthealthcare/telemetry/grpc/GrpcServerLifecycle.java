package tn.smarthealthcare.telemetry.grpc;

import io.grpc.Server;
import io.grpc.ServerBuilder;
import io.grpc.protobuf.services.ProtoReflectionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

/** Demarre / arrete le serveur gRPC avec le cycle de vie de Spring. */
@Component
public class GrpcServerLifecycle implements SmartLifecycle {

    private static final Logger log = LoggerFactory.getLogger(GrpcServerLifecycle.class);

    private final TelemetryGrpcService service;
    private final int port;
    private Server server;

    public GrpcServerLifecycle(TelemetryGrpcService service, @Value("${telemetry.grpc.port:9091}") int port) {
        this.service = service;
        this.port = port;
    }

    @Override
    public void start() {
        try {
            server = ServerBuilder.forPort(port)
                    .addService(service)
                    .addService(ProtoReflectionService.newInstance())
                    .build()
                    .start();
            log.info("Serveur gRPC demarre sur le port {}", port);
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de demarrer le serveur gRPC sur le port " + port, e);
        }
    }

    @Override
    public void stop() {
        if (server == null) return;
        try {
            server.shutdown().awaitTermination(5, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            server.shutdownNow();
        }
    }

    @Override
    public boolean isRunning() {
        return server != null && !server.isShutdown();
    }
}
