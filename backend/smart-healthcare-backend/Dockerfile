
# =====================================================
# SMART HEALTHCARE - IMAGE GLOBALE
# =====================================================

FROM maven:3.9.12-eclipse-temurin-17 AS java-build

WORKDIR /workspace

COPY api-gateway ./api-gateway
COPY patient-portal-service ./patient-portal-service
COPY patient-insurance-service ./patient-insurance-service
COPY medical-dashboard-service ./medical-dashboard-service
COPY alert-orchestrator ./alert-orchestrator
COPY telemetry-alert-service ./telemetry-alert-service

RUN mvn -B -f api-gateway/pom.xml clean package -DskipTests \
 && mvn -B -f patient-portal-service/pom.xml clean package -DskipTests \
 && mvn -B -f patient-insurance-service/pom.xml clean package -DskipTests \
 && mvn -B -f medical-dashboard-service/pom.xml clean package -DskipTests \
 && mvn -B -f alert-orchestrator/pom.xml clean package -DskipTests \
 && mvn -B -f telemetry-alert-service/pom.xml clean package -DskipTests

# =====================================================
# RUNTIME JAVA + PYTHON
# =====================================================

FROM python:3.11-slim

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends openjdk-17-jre-headless \
 && rm -rf /var/lib/apt/lists/*

RUN java -version && python3 --version

RUN mkdir -p /app/jars

COPY --from=java-build /workspace/api-gateway/target/api-gateway-1.0.0.jar /app/jars/api-gateway.jar
COPY --from=java-build /workspace/patient-portal-service/target/patient-portal-service-1.0.0.jar /app/jars/portal.jar
COPY --from=java-build /workspace/patient-insurance-service/target/patient-insurance-service-1.0.0.jar /app/jars/insurance.jar
COPY --from=java-build /workspace/medical-dashboard-service/target/medical-dashboard-service-1.0.0.jar /app/jars/dashboard.jar
COPY --from=java-build /workspace/alert-orchestrator/target/alert-orchestrator-1.0.0.jar /app/jars/orchestrator.jar
COPY --from=java-build /workspace/telemetry-alert-service/target/telemetry-alert-service-1.0.0.jar /app/jars/telemetry.jar

# =====================================================
# SIMULATEUR IOT
# =====================================================

WORKDIR /app/iot

COPY iot-sensor-simulator/requirements.txt .
COPY iot-sensor-simulator/proto ./proto
COPY iot-sensor-simulator/sensor_simulator.py .

RUN pip install --no-cache-dir -r requirements.txt \
 && mkdir -p generated \
 && python3 -m grpc_tools.protoc \
    -Iproto \
    --python_out=generated \
    --grpc_python_out=generated \
    proto/telemetry.proto

ENV PYTHONPATH=/app/iot/generated
ENV ENABLE_IOT_SIMULATOR=false
ENV TELEMETRY_HOST=localhost:9091

# =====================================================
# CONFIGURATION
# =====================================================

WORKDIR /app

ENV PORT=8085
ENV PORTAL_URL=http://localhost:8082
ENV INSURANCE_URL=http://localhost:8083
ENV DASHBOARD_URL=http://localhost:8086
ENV ORCHESTRATOR_URL=http://localhost:8084

ENV TELEMETRY_GRPC_HOST=localhost
ENV TELEMETRY_GRPC_PORT=9091
ENV TELEMETRY_HTTP_URL=http://localhost:8087

ENV JAVA_OPTS="-XX:MaxRAMPercentage=35.0 -XX:+ExitOnOutOfMemoryError"docker compose ps
EXPOSE 8082 8083 8084 8085 8086 8087 9091

COPY start-all.sh /app/start-all.sh

RUN chmod +x /app/start-all.sh

ENTRYPOINT ["/app/start-all.sh"]
