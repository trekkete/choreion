package it.trekkete.choreion.content;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ChoreographyRepository extends JpaRepository<Choreography, UUID> {

    List<Choreography> findAllByPieceIdOrderByStartStepAscNameAsc(UUID pieceId);

    List<Choreography> findAllByPieceIdIn(Collection<UUID> pieceIds);
}
