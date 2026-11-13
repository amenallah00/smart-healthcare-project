FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src/main/proto ./src/main/proto
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B clean package -DskipTests

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=build /app/target/telemetry-alert-service-1.0.0.jar app.jar
# 9091 = gRPC, 8087 = supervision HTTP
EXPOSE 9091 8087
ENTRYPOINT ["java", "-jar", "app.jar"]
