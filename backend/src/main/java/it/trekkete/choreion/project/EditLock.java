package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "edit_locks")
public class EditLock {

    @Id
    @Column(name = "project_id")
    private UUID projectId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "acquired_at", nullable = false)
    private Instant acquiredAt;

    @Column(name = "heartbeat_at", nullable = false)
    private Instant heartbeatAt;

    protected EditLock() {
    }

    public EditLock(UUID projectId, UUID userId, Instant now) {
        this.projectId = projectId;
        this.userId = userId;
        this.acquiredAt = now;
        this.heartbeatAt = now;
    }

    public UUID getProjectId() { return projectId; }
    public UUID getUserId() { return userId; }
    public Instant getAcquiredAt() { return acquiredAt; }
    public Instant getHeartbeatAt() { return heartbeatAt; }

    public void takeOver(UUID userId, Instant now) {
        this.userId = userId;
        this.acquiredAt = now;
        this.heartbeatAt = now;
    }

    public void heartbeat(Instant now) {
        this.heartbeatAt = now;
    }
}
