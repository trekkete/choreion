package it.trekkete.choreion.project;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface InvitationRepository extends JpaRepository<Invitation, UUID> {

    Optional<Invitation> findByCodeHash(String codeHash);

    List<Invitation> findAllByProjectIdOrderByCreatedAtDesc(UUID projectId);

    List<Invitation> findAllByProjectIdAndAthleteId(UUID projectId, UUID athleteId);
}
