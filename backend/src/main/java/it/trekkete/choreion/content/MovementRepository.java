package it.trekkete.choreion.content;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MovementRepository extends JpaRepository<Movement, Movement.Key> {

    List<Movement> findAllByChoreographyId(UUID choreographyId);

    List<Movement> findAllByChoreographyIdIn(Collection<UUID> choreographyIds);

    boolean existsByChoreographyIdInAndAthleteId(Collection<UUID> choreographyIds, UUID athleteId);
}
