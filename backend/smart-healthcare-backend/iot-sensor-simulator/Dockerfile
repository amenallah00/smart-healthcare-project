FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY proto ./proto
COPY sensor_simulator.py .
# Genere les stubs a la construction
RUN mkdir -p generated && python -m grpc_tools.protoc -Iproto --python_out=generated --grpc_python_out=generated proto/telemetry.proto
ENV TELEMETRY_HOST=telemetry-alert-service:9091
ENTRYPOINT ["python", "sensor_simulator.py"]
