package it.trekkete.choreion.content;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "athletes")
public class Athlete {

    @Id
    private UUID id;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String initial;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AthleteCategory category;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected Athlete() {
    }

    public Athlete(UUID id, UUID projectId) {
        this.id = id;
        this.projectId = projectId;
    }

    public UUID getId() { return id; }
    public UUID getProjectId() { return projectId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getInitial() { return initial; }
    public void setInitial(String initial) { this.initial = initial; }
    public AthleteCategory getCategory() { return category; }
    public void setCategory(AthleteCategory category) { this.category = category; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
