package it.trekkete.choreion.project;

import java.io.Serializable;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** Which athlete a user "is" within a project (default centre of the athlete view). */
@Entity
@Table(name = "athlete_mappings")
@IdClass(AthleteMapping.Key.class)
public class AthleteMapping {

    @Id
    @Column(name = "project_id")
    private UUID projectId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "athlete_id", nullable = false)
    private UUID athleteId;

    protected AthleteMapping() {
    }

    public AthleteMapping(UUID projectId, UUID userId, UUID athleteId) {
        this.projectId = projectId;
        this.userId = userId;
        this.athleteId = athleteId;
    }

    public UUID getProjectId() { return projectId; }
    public UUID getUserId() { return userId; }
    public UUID getAthleteId() { return athleteId; }
    public void setAthleteId(UUID athleteId) { this.athleteId = athleteId; }

    public record Key(UUID projectId, UUID userId) implements Serializable {
        public Key() {
            this(null, null);
        }
    }
}
