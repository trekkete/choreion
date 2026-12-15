# Build context: repository root (needs ./VERSION).
# Maven comes with the image (#64): downloading it with the wrapper failed on some CI runners
# every time, retries included. Same Maven line as .mvn/wrapper (3.10).
FROM maven:3.10-eclipse-temurin-21 AS build
WORKDIR /src
COPY VERSION ./
COPY backend/pom.xml backend/
WORKDIR /src/backend
# Dependencies from Maven Central: retry a few times if the download fails for a moment.
RUN for attempt in 1 2 3; do \
      mvn -B -q -Drevision="$(cat ../VERSION)" dependency:go-offline && exit 0; \
      echo "Dependency download failed (attempt $attempt), retrying"; sleep $((attempt * 15)); \
    done; exit 1
COPY backend/src src
RUN mvn -B -q -Drevision="$(cat ../VERSION)" -DskipTests package \
    && cp target/choreion-backend-*.jar /app.jar

FROM eclipse-temurin:21-jre
RUN groupadd --system choreion && useradd --system --gid choreion choreion \
    && apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app.jar /app/app.jar
USER choreion
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
    CMD curl -fsS http://localhost:8080/actuator/health/readiness || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
