package it.trekkete.choreion.document;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProjectSnapshotRepository extends JpaRepository<ProjectSnapshot, UUID> {

    /** Metadata only: the document can be large. */
    @Query("select new it.trekkete.choreion.document.ProjectSnapshotRepository$SnapshotInfo("
            + "s.id, s.name, s.createdBy, s.createdAt) from ProjectSnapshot s "
            + "where s.projectId = :projectId order by s.createdAt desc")
    List<SnapshotInfo> findInfoByProjectId(UUID projectId);

    record SnapshotInfo(UUID id, String name, UUID createdBy, Instant createdAt) {
    }
}
