# Build context: repository root (needs ./VERSION).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY VERSION ./
COPY backend/.mvn backend/.mvn
COPY backend/mvnw backend/pom.xml backend/
WORKDIR /src/backend
# The wrapper downloads Maven and the dependencies from Maven Central, which now and then fails
# for a moment (#64): retry a few times, waiting longer each time, before giving up.
RUN for attempt in 1 2 3 4 5; do \
      ./mvnw -B -q -Drevision="$(cat ../VERSION)" dependency:go-offline && exit 0; \
      echo "Maven download failed (attempt $attempt), retrying"; sleep $((attempt * 10)); \
    done; exit 1
COPY backend/src src
RUN ./mvnw -B -q -Drevision="$(cat ../VERSION)" -DskipTests package \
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
