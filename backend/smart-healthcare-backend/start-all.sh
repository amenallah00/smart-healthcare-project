#!/bin/sh
set -eu

APP_DIR="/app"
PIDS=""

log() {
    echo "[$(date -Iseconds)] $*"
}

stop_all() {
    log "Arr?t des microservices..."
    trap - TERM INT
    for pid in $PIDS; do
        kill -TERM "$pid" 2>/dev/null || true
    done
    for pid in $PIDS; do
        wait "$pid" 2>/dev/null || true
    done
    log "Tous les processus sont arr?t?s."
}

check_processes() {
    for pid in $PIDS; do
        if ! kill -0 "$pid" 2>/dev/null; then
            log "ERREUR : un microservice s'est arr?t?."
            return 1
        fi
    done
}

start_service() {
    name="$1"
    jar="$2"
    shift 2

    log "D?marrage de $name..."
    java $JAVA_OPTS -jar "$APP_DIR/jars/$jar" "$@" &
    pid=$!
    PIDS="$PIDS $pid"
    log "$name d?marr? (PID=$pid)."
}

wait_http() {
    name="$1"
    url="$2"
    attempts="${3:-60}"

    log "Attente de $name : $url"

    i=0
    while [ "$i" -lt "$attempts" ]; do
        check_processes || return 1

        if python3 -c '
import sys, urllib.request
try:
    urllib.request.urlopen(sys.argv[1], timeout=2)
except Exception:
    sys.exit(1)
' "$url"; then
            log "$name est disponible."
            return 0
        fi

        i=$((i + 1))
        sleep 2
    done

    log "ERREUR : d?lai d?pass? pour $name."
    return 1
}

wait_grpc() {
    log "Attente du serveur gRPC sur 9091..."
    i=0

    while [ "$i" -lt 60 ]; do
        check_processes || return 1

        if python3 -c '
import socket, sys
try:
    s = socket.create_connection(("127.0.0.1", 9091), timeout=2)
    s.close()
except OSError:
    sys.exit(1)
'; then
            log "Port gRPC 9091 accessible."
            return 0
        fi

        i=$((i + 1))
        sleep 2
    done

    log "ERREUR : serveur gRPC indisponible."
    return 1
}

trap 'stop_all' TERM INT

export PORT="${PORT:-8085}"
export PORTAL_URL="${PORTAL_URL:-http://localhost:8082}"
export INSURANCE_URL="${INSURANCE_URL:-http://localhost:8083}"
export DASHBOARD_URL="${DASHBOARD_URL:-http://localhost:8086}"
export ORCHESTRATOR_URL="${ORCHESTRATOR_URL:-http://localhost:8084}"
export TELEMETRY_GRPC_HOST="${TELEMETRY_GRPC_HOST:-localhost}"
export TELEMETRY_GRPC_PORT="${TELEMETRY_GRPC_PORT:-9091}"
export TELEMETRY_HTTP_URL="${TELEMETRY_HTTP_URL:-http://localhost:8087}"

JAVA_OPTS="${JAVA_OPTS:--XX:MaxRAMPercentage=35.0 -XX:+ExitOnOutOfMemoryError}"

log "D?marrage de Smart Healthcare..."
log "Gateway port : $PORT"

# 1. Telemetry
start_service "Telemetry" "telemetry.jar"
wait_http "Telemetry HTTP" "http://localhost:8087/actuator/health"
wait_grpc

# 2. Patient Insurance
start_service "Patient Insurance" "insurance.jar"
wait_http "Patient Insurance" "http://localhost:8083/actuator/health"

# 3. Patient Portal
start_service "Patient Portal" "portal.jar"
wait_http "Patient Portal" "http://localhost:8082/actuator/health"

# 4. Medical Dashboard
start_service "Medical Dashboard" "dashboard.jar"
wait_http "Medical Dashboard" "http://localhost:8086/actuator/health"

# 5. Alert Orchestrator
start_service "Alert Orchestrator" "orchestrator.jar"
wait_http "Alert Orchestrator" "http://localhost:8084/actuator/health"

# 6. API Gateway
start_service "API Gateway" "api-gateway.jar"

# V?rification du d?marrage de la Gateway
wait_http "API Gateway" "http://localhost:${PORT}/actuator/health"

# 7. Simulateur IoT facultatif
if [ "${ENABLE_IOT_SIMULATOR:-false}" = "true" ]; then
    log "D?marrage du simulateur IoT..."
    cd /app/iot
    TELEMETRY_HOST="${TELEMETRY_HOST:-localhost:9091}" \
        python3 sensor_simulator.py &
    PIDS="$PIDS $!"
    cd "$APP_DIR"
fi

log "Smart Healthcare est op?rationnel."

# Surveillance des processus
while true; do
    check_processes || break
    sleep 5
done

log "Un processus critique s'est arr?t?."
stop_all
exit 1
