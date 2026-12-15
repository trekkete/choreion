package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One step of an admin access (requested, approved, …, opened), shown to the owner (D89). */
@Entity
@Table(name = "project_access_log")
public class ProjectAccessLogEntry {

    public enum Action { REQUESTED, APPROVED, DENIED, REVOKED, WITHDRAWN, OPENED }

    @Id
    private UUID id;

    @Column(name = "request_id", nullable = false)
    private UUID requestId;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    /** Who did it (the admin or the owner); null if the account was deleted. */
    @Column(name = "user_id")
    private UUID userId;

    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    @Column(nullable = false)
    private Action action;

    @Column(nullable = false)
    private Instant at;

    protected ProjectAccessLogEntry() {
    }

    public ProjectAccessLogEntry(ProjectAccessRequest request, UUID userId, Action action, Instant at) {
        this.id = UUID.randomUUID();
        this.requestId = request.getId();
        this.projectId = request.getProjectId();
        this.userId = userId;
        this.action = action;
        this.at = at;
    }

    public UUID getRequestId() { return requestId; }
    public UUID getUserId() { return userId; }
    public Action getAction() { return action; }
    public Instant getAt() { return at; }
}
