package it.trekkete.choreion.document;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A named version of a project saved explicitly by an editor, restorable later (D23). */
@Entity
@Table(name = "project_snapshots")
public class ProjectSnapshot {

    @Id
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(nullable = false)
    private String name;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String document;

    protected ProjectSnapshot() {
    }

    public ProjectSnapshot(UUID projectId, String name, UUID createdBy, Instant createdAt, String document) {
        this.id = UUID.randomUUID();
        this.projectId = projectId;
        this.name = name;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
        this.document = document;
    }

    public UUID getId() { return id; }
    public UUID getProjectId() { return projectId; }
    public String getName() { return name; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public String getDocument() { return document; }
}
