package it.trekkete.choreion.content;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A musical piece ("brano"). */
@Entity
@Table(name = "pieces")
public class Piece {

    @Id
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(nullable = false)
    private String name;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PieceSection section;

    @Column(nullable = false)
    private int bpm;

    /** Length of the piece in slow steps (D69). */
    @Column(name = "length_steps", nullable = false)
    private int lengthSteps;

    @Enumerated(EnumType.STRING)
    @Column(name = "merit_class_override")
    private MeritClass meritClassOverride;

    @Column(name = "flag_bearers_involved", nullable = false)
    private boolean flagBearersInvolved;

    protected Piece() {
    }

    public Piece(UUID id, UUID projectId) {
        this.id = id;
        this.projectId = projectId;
    }

    public UUID getId() { return id; }
    public UUID getProjectId() { return projectId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public PieceSection getSection() { return section; }
    public void setSection(PieceSection section) { this.section = section; }
    public int getBpm() { return bpm; }
    public void setBpm(int bpm) { this.bpm = bpm; }
    public int getLengthSteps() { return lengthSteps; }
    public void setLengthSteps(int lengthSteps) { this.lengthSteps = lengthSteps; }

    /** Derived: slow steps × 120 / BPM (a slow step lasts two beats). */
    public BigDecimal getDurationSeconds() {
        return durationOf(lengthSteps, bpm);
    }

    public static BigDecimal durationOf(int lengthSteps, int bpm) {
        return BigDecimal.valueOf(lengthSteps * 120L).divide(BigDecimal.valueOf(bpm), 2, RoundingMode.HALF_UP);
    }
    public MeritClass getMeritClassOverride() { return meritClassOverride; }
    public void setMeritClassOverride(MeritClass meritClassOverride) { this.meritClassOverride = meritClassOverride; }
    public boolean isFlagBearersInvolved() { return flagBearersInvolved; }
    public void setFlagBearersInvolved(boolean flagBearersInvolved) { this.flagBearersInvolved = flagBearersInvolved; }

    public MeritClass getComputedMeritClass() {
        return MeritClass.fromDuration(getDurationSeconds());
    }

    public MeritClass getEffectiveMeritClass() {
        return meritClassOverride != null ? meritClassOverride : getComputedMeritClass();
    }
}
