package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A link to join a project (#93, D91): single use, expiring, revocable. */
@Entity
@Table(name = "invitations")
public class Invitation {

    public enum Status { ACTIVE, USED, EXPIRED, REVOKED }

    @Id
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(name = "code_hash", nullable = false)
    private String codeHash;

    /** EDITOR or ATHLETE. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProjectRole role;

    /** The athlete the person will be linked to (ATHLETE links only). */
    @Column(name = "athlete_id")
    private UUID athleteId;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "used_by")
    private UUID usedBy;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    protected Invitation() {
    }

    public Invitation(UUID projectId, String codeHash, ProjectRole role, UUID athleteId, UUID createdBy,
            Instant now, Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.projectId = projectId;
        this.codeHash = codeHash;
        this.role = role;
        this.athleteId = athleteId;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.expiresAt = expiresAt;
    }

    public Status statusAt(Instant now) {
        if (usedAt != null) {
            return Status.USED;
        }
        if (revokedAt != null) {
            return Status.REVOKED;
        }
        return expiresAt.isAfter(now) ? Status.ACTIVE : Status.EXPIRED;
    }

    public void use(UUID userId, Instant now) {
        this.usedBy = userId;
        this.usedAt = now;
    }

    public void revoke(Instant now) {
        this.revokedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getProjectId() { return projectId; }
    public ProjectRole getRole() { return role; }
    public UUID getAthleteId() { return athleteId; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getUsedAt() { return usedAt; }
    public UUID getUsedBy() { return usedBy; }
}
