package it.trekkete.choreion.content;

import java.io.Serializable;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** The path of one athlete in one choreography. */
@Entity
@Table(name = "movements")
@IdClass(Movement.Key.class)
public class Movement {

    @Id
    @Column(name = "choreography_id")
    private UUID choreographyId;

    @Id
    @Column(name = "athlete_id")
    private UUID athleteId;

    /** JSON array of {@link Position}. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String positions;

    protected Movement() {
    }

    public Movement(UUID choreographyId, UUID athleteId, String positions) {
        this.choreographyId = choreographyId;
        this.athleteId = athleteId;
        this.positions = positions;
    }

    public UUID getChoreographyId() { return choreographyId; }
    public UUID getAthleteId() { return athleteId; }
    public String getPositions() { return positions; }
    public void setPositions(String positions) { this.positions = positions; }

    public record Key(UUID choreographyId, UUID athleteId) implements Serializable {
        public Key() {
            this(null, null);
        }
    }
}
