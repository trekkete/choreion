package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectAccessRequestRepository extends JpaRepository<ProjectAccessRequest, UUID> {

    List<ProjectAccessRequest> findAllByProjectIdOrderByRequestedAtDesc(UUID projectId);

    List<ProjectAccessRequest> findAllByAdminIdAndStatusIn(UUID adminId, List<AccessRequestStatus> statuses);

    Optional<ProjectAccessRequest> findFirstByProjectIdAndAdminIdAndStatusAndExpiresAtAfter(UUID projectId,
            UUID adminId, AccessRequestStatus status, Instant now);

    boolean existsByProjectIdAndAdminIdAndStatus(UUID projectId, UUID adminId, AccessRequestStatus status);

    default Optional<ProjectAccessRequest> findActive(UUID projectId, UUID adminId, Instant now) {
        return findFirstByProjectIdAndAdminIdAndStatusAndExpiresAtAfter(projectId, adminId,
                AccessRequestStatus.APPROVED, now);
    }
}
