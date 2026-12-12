package it.trekkete.choreion.content;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AthleteRepository extends JpaRepository<Athlete, UUID> {

    List<Athlete> findAllByProjectIdOrderByCategoryAscSortOrderAscNameAsc(UUID projectId);

    boolean existsByProjectIdAndCategoryAndInitialAndIdNot(UUID projectId, AthleteCategory category,
            String initial, UUID id);

    @Query("select coalesce(max(a.sortOrder), 0) from Athlete a where a.projectId = :projectId")
    int maxSortOrder(UUID projectId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Athlete a where a.projectId = :projectId and a.id not in :keep")
    void deleteByProjectIdAndIdNotIn(UUID projectId, java.util.Collection<UUID> keep);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Athlete a where a.projectId = :projectId")
    void deleteAllByProjectId(UUID projectId);
}
