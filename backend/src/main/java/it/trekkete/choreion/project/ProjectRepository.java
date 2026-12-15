package it.trekkete.choreion.project;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    List<Project> findAllByOrderByNameAsc();

    /** Projects the user owns or is a member of. */
    @Query("select p from Project p where p.ownerId = :userId or p.id in "
            + "(select m.projectId from ProjectMember m where m.userId = :userId) order by p.name")
    List<Project> findAllForUser(UUID userId);

    /** Projects an admin may open thanks to an approved, unexpired request (D89). */
    @Query("select p from Project p where p.id in (select r.projectId from ProjectAccessRequest r "
            + "where r.adminId = :adminId and r.status = :status and r.expiresAt > :now) order by p.name")
    List<Project> findAllWithRequest(UUID adminId, AccessRequestStatus status, java.time.Instant now);

    default List<Project> findAllGrantedTo(UUID adminId, java.time.Instant now) {
        return findAllWithRequest(adminId, AccessRequestStatus.APPROVED, now);
    }

    boolean existsByOwnerId(UUID ownerId);

    long countByOwnerId(UUID ownerId);

    long countByOwnerIdAndParkedFalse(UUID ownerId);
}
