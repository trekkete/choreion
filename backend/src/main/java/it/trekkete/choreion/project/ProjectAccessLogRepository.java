package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectAccessLogRepository extends JpaRepository<ProjectAccessLogEntry, UUID> {

    List<ProjectAccessLogEntry> findTop100ByProjectIdOrderByAtDesc(UUID projectId);

    boolean existsByRequestIdAndActionAndAtAfter(UUID requestId, ProjectAccessLogEntry.Action action, Instant after);
}
