package it.trekkete.choreion.content;

import java.math.BigDecimal;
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

    @Column(name = "duration_seconds", nullable = false, precision = 7, scale = 2)
    private BigDecimal durationSeconds;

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
    public BigDecimal getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(BigDecimal durationSeconds) { this.durationSeconds = durationSeconds; }
    public MeritClass getMeritClassOverride() { return meritClassOverride; }
    public void setMeritClassOverride(MeritClass meritClassOverride) { this.meritClassOverride = meritClassOverride; }
    public boolean isFlagBearersInvolved() { return flagBearersInvolved; }
    public void setFlagBearersInvolved(boolean flagBearersInvolved) { this.flagBearersInvolved = flagBearersInvolved; }

    public MeritClass getComputedMeritClass() {
        return MeritClass.fromDuration(durationSeconds);
    }

    public MeritClass getEffectiveMeritClass() {
        return meritClassOverride != null ? meritClassOverride : getComputedMeritClass();
    }
}
