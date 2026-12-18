package it.trekkete.choreion.content;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * A choreography inside a piece: a timeline slot (start + length, in slow steps) during which some
 * athletes move. Gaps between choreographies are pauses (decision D36).
 */
@Entity
@Table(name = "choreographies")
public class Choreography {

    @Id
    private UUID id;

    @Column(name = "piece_id", nullable = false)
    private UUID pieceId;

    @Column(nullable = false)
    private String name;

    @Column(name = "start_step", nullable = false)
    private int startStep;

    @Column(name = "length_steps", nullable = false)
    private int lengthSteps;

    @Enumerated(EnumType.STRING)
    @Column(name = "wind_pace", nullable = false)
    private Pace windPace;

    @Enumerated(EnumType.STRING)
    @Column(name = "percussion_pace", nullable = false)
    private Pace percussionPace;

    @Enumerated(EnumType.STRING)
    @Column(name = "flag_bearer_pace", nullable = false)
    private Pace flagBearerPace;

    /** Seen only by the owner and the editors until published (#108). */
    @Column(nullable = false)
    private boolean draft;

    @Column(name = "published_at")
    private java.time.Instant publishedAt;

    protected Choreography() {
    }

    public Choreography(UUID id, UUID pieceId) {
        this.id = id;
        this.pieceId = pieceId;
    }

    public UUID getId() { return id; }
    public UUID getPieceId() { return pieceId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getStartStep() { return startStep; }
    public void setStartStep(int startStep) { this.startStep = startStep; }
    public int getLengthSteps() { return lengthSteps; }
    public void setLengthSteps(int lengthSteps) { this.lengthSteps = lengthSteps; }
    public Pace getWindPace() { return windPace; }
    public void setWindPace(Pace windPace) { this.windPace = windPace; }
    public Pace getPercussionPace() { return percussionPace; }
    public void setPercussionPace(Pace percussionPace) { this.percussionPace = percussionPace; }
    public Pace getFlagBearerPace() { return flagBearerPace; }
    public void setFlagBearerPace(Pace flagBearerPace) { this.flagBearerPace = flagBearerPace; }

    /** Last slow step (inclusive) occupied by the choreography. */
    public int getEndStep() {
        return startStep + lengthSteps - 1;
    }

    public boolean overlaps(Choreography other) {
        return startStep <= other.getEndStep() && other.getStartStep() <= getEndStep();
    }

    public Pace paceFor(AthleteCategory category) {
        return switch (category) {
            case WIND -> windPace;
            case PERCUSSION -> percussionPace;
            case FLAG_BEARER -> flagBearerPace;
        };
    }

    /** Default paces (D16): drums fast; winds slow when they play, fast in percussion-only pieces. */
    public void applyDefaultPaces(PieceSection section) {
        this.percussionPace = Pace.FAST;
        this.windPace = section == PieceSection.PERCUSSION ? Pace.FAST : Pace.SLOW;
        this.flagBearerPace = Pace.FAST;
    }

    public boolean isDraft() { return draft; }
    public java.time.Instant getPublishedAt() { return publishedAt; }

    /** Draft (true) or published now (false): publishing records the moment, to tell the athletes. */
    public void setDraft(boolean draft, java.time.Instant now) {
        if (this.draft && !draft) {
            this.publishedAt = now;
        }
        this.draft = draft;
    }
}
