package it.trekkete.choreion.project;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AthleteMappingRepository extends JpaRepository<AthleteMapping, AthleteMapping.Key> {

    List<AthleteMapping> findAllByProjectId(UUID projectId);

    Optional<AthleteMapping> findByProjectIdAndUserId(UUID projectId, UUID userId);

    Optional<AthleteMapping> findByProjectIdAndAthleteId(UUID projectId, UUID athleteId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AthleteMapping m where m.projectId = :projectId and m.userId = :userId")
    void deleteByProjectIdAndUserId(UUID projectId, UUID userId);
}
