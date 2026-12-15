package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * An admin asks the owner to open their project (D89). Once approved it lasts until
 * {@code expiresAt}, unless the owner revokes it first.
 */
@Entity
@Table(name = "project_access_requests")
public class ProjectAccessRequest {

    @Id
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(name = "admin_id", nullable = false)
    private UUID adminId;

    @Column(nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AccessRequestStatus status;

    @Column(name = "requested_at", nullable = false)
    private Instant requestedAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "expires_at")
    private Instant expiresAt;

    protected ProjectAccessRequest() {
    }

    public ProjectAccessRequest(UUID projectId, UUID adminId, String reason, Instant now) {
        this.id = UUID.randomUUID();
        this.projectId = projectId;
        this.adminId = adminId;
        this.reason = reason;
        this.status = AccessRequestStatus.PENDING;
        this.requestedAt = now;
    }

    public boolean isActive(Instant now) {
        return status == AccessRequestStatus.APPROVED && expiresAt != null && expiresAt.isAfter(now);
    }

    public void approve(Instant now, Instant until) {
        status = AccessRequestStatus.APPROVED;
        decidedAt = now;
        expiresAt = until;
    }

    public void close(AccessRequestStatus newStatus, Instant now) {
        status = newStatus;
        if (decidedAt == null) {
            decidedAt = now;
        }
        if (expiresAt != null && expiresAt.isAfter(now)) {
            expiresAt = now;
        }
    }

    public UUID getId() { return id; }
    public UUID getProjectId() { return projectId; }
    public UUID getAdminId() { return adminId; }
    public String getReason() { return reason; }
    public AccessRequestStatus getStatus() { return status; }
    public Instant getRequestedAt() { return requestedAt; }
    public Instant getDecidedAt() { return decidedAt; }
    public Instant getExpiresAt() { return expiresAt; }
}
