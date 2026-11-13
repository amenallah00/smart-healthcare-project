#!/usr/bin/env python3
"""
Capteur IoT virtuel (patient a domicile) -> envoie des constantes vitales en streaming gRPC
vers telemetry-alert-service (RPC bidirectionnel StreamVitals).

Exemples :
    python sensor_simulator.py --patient PAT-001                       # mesures normales
    python sensor_simulator.py --patient PAT-001 --scenario cardiac --anomaly-after 8
    python sensor_simulator.py --patient PAT-002 --scenario respiratory --anomaly-after 5
    python sensor_simulator.py --patient PAT-004 --scenario fall --anomaly-after 5
Scenarios : normal | cardiac | respiratory | fall | hypertension | fever
"""
import argparse
import os
import random
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
PROTO_DIR = os.environ.get("PROTO_DIR") or next(
    (p for p in (os.path.join(HERE, "proto"),
                 os.path.join(HERE, "..", "telemetry-alert-service", "src", "main", "proto")) if os.path.isdir(p)),
    os.path.join(HERE, "proto"))
GEN_DIR = os.path.join(HERE, "generated")


def load_stubs():
    """Genere (si besoin) puis importe les stubs Python a partir de telemetry.proto."""
    sys.path.insert(0, GEN_DIR)
    try:
        import telemetry_pb2, telemetry_pb2_grpc  # noqa
    except ImportError:
        os.makedirs(GEN_DIR, exist_ok=True)
        subprocess.check_call([sys.executable, "-m", "grpc_tools.protoc", f"-I{PROTO_DIR}",
                               f"--python_out={GEN_DIR}", f"--grpc_python_out={GEN_DIR}",
                               os.path.join(PROTO_DIR, "telemetry.proto")])
        import importlib
        importlib.invalidate_caches()
    import telemetry_pb2, telemetry_pb2_grpc
    return telemetry_pb2, telemetry_pb2_grpc


def reading(scenario, anomaly, t):
    """Retourne (hr, spo2, temp, sys, dia, fall) pour la seconde t."""
    hr = random.randint(68, 82)
    spo2 = random.randint(95, 99)
    temp = round(random.uniform(36.5, 37.1), 1)
    sys_, dia = random.randint(118, 132), random.randint(76, 86)
    fall = False
    if anomaly:
        if scenario == "cardiac":
            hr = random.randint(158, 185)
        elif scenario == "respiratory":
            spo2 = random.randint(78, 84)
            hr = random.randint(105, 118)
        elif scenario == "fall":
            fall = True
        elif scenario == "hypertension":
            sys_, dia = random.randint(185, 200), random.randint(105, 115)
        elif scenario == "fever":
            temp = round(random.uniform(39.6, 40.5), 1)
    return hr, spo2, temp, sys_, dia, fall


def main():
    ap = argparse.ArgumentParser(description="Capteur IoT virtuel (gRPC)")
    ap.add_argument("--host", default=os.environ.get("TELEMETRY_HOST", "localhost:9091"))
    ap.add_argument("--patient", default=os.environ.get("PATIENT_ID", "PAT-001"))
    ap.add_argument("--sensor", default=None, help="identifiant du capteur (defaut : SENSOR-<patient>)")
    ap.add_argument("--scenario", default=os.environ.get("SCENARIO", "normal"),
                    choices=["normal", "cardiac", "respiratory", "fall", "hypertension", "fever"])
    ap.add_argument("--anomaly-after", type=int, default=int(os.environ.get("ANOMALY_AFTER", "10")),
                    help="secondes avant le debut de l'anomalie")
    ap.add_argument("--interval", type=float, default=1.0, help="secondes entre deux mesures")
    ap.add_argument("--duration", type=int, default=0, help="duree totale en secondes (0 = infini)")
    args = ap.parse_args()

    import grpc
    pb2, pb2_grpc = load_stubs()
    sensor_id = args.sensor or f"SENSOR-{args.patient}"
    channel = grpc.insecure_channel(args.host)
    stub = pb2_grpc.TelemetryServiceStub(channel)
    start = time.time()
    print(f"[capteur {sensor_id}] patient={args.patient} scenario={args.scenario} -> {args.host}")

    def measures():
        n = 0
        while True:
            t = time.time() - start
            if args.duration and t > args.duration:
                return
            anomaly = args.scenario != "normal" and t >= args.anomaly_after
            hr, spo2, temp, sys_, dia, fall = reading(args.scenario, anomaly, t)
            n += 1
            print(f"  #{n:03d} FC={hr:3d} SpO2={spo2:3d}% T={temp}C TA={sys_}/{dia}" + (" CHUTE!" if fall else "")
                  + ("  <-- ANOMALIE" if anomaly else ""))
            yield pb2.VitalSigns(patient_id=args.patient, sensor_id=sensor_id, timestamp_ms=int(time.time() * 1000),
                                 heart_rate=hr, spo2=spo2, temperature=temp, systolic=sys_, diastolic=dia,
                                 fall_detected=fall)
            time.sleep(args.interval)

    try:
        for ack in stub.StreamVitals(measures()):
            if ack.alert_raised:
                print(f"      >>> ALERTE envoyee a la centrale : {ack.status} ({pb2.Severity.Name(ack.severity)})")
    except grpc.RpcError as e:
        print(f"Erreur gRPC : {e.code()} - {e.details()}")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\nCapteur arrete.")


if __name__ == "__main__":
    main()
