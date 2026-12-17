package it.trekkete.choreion.content;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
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

    /** Tempo changes from the piece BPM (D72), ascending by beat. */
    @Convert(converter = TempoChangesConverter.class)
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tempo_changes", nullable = false, columnDefinition = "jsonb")
    private List<TempoChange> tempoChanges = List.of();

    @Enumerated(EnumType.STRING)
    @Column(name = "merit_class_override")
    private MeritClass meritClassOverride;

    /** Fine offset of the audio against the tempo map, in milliseconds (D73). */
    @Column(name = "audio_offset_ms", nullable = false)
    private int audioOffsetMs;

    @Column(name = "flag_bearers_involved", nullable = false)
    private boolean flagBearersInvolved;

    /** Seen only by the owner and the editors until published (#108). */
    @Column(nullable = false)
    private boolean draft;

    @Column(name = "published_at")
    private java.time.Instant publishedAt;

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

    public int getAudioOffsetMs() { return audioOffsetMs; }
    public void setAudioOffsetMs(int audioOffsetMs) { this.audioOffsetMs = audioOffsetMs; }
    public List<TempoChange> getTempoChanges() { return tempoChanges; }
    public void setTempoChanges(List<TempoChange> tempoChanges) {
        this.tempoChanges = tempoChanges == null ? List.of() : List.copyOf(tempoChanges);
    }

    /**
     * Derived: time of the 2 × slow steps beats, i.e. slow steps × 120 / BPM at constant tempo, with
     * the tempo changes applied otherwise (D69, D72).
     */
    public BigDecimal getDurationSeconds() {
        return durationOf(lengthSteps, bpm, tempoChanges);
    }

    public static BigDecimal durationOf(int lengthSteps, int bpm, List<TempoChange> changes) {
        return BigDecimal.valueOf(TempoMap.seconds(bpm, changes, 2.0 * lengthSteps)).setScale(2, RoundingMode.HALF_UP);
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
