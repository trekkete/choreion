package it.trekkete.choreion.license;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "licenses")
public class License {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LicensePlan plan;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LicenseSource source;

    @Column(name = "max_projects")
    private Integer maxProjects;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    @Column(name = "auto_renew", nullable = false)
    private boolean autoRenew;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    private String note;

    @Column(name = "external_ref")
    private String externalRef;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected License() {
    }

    public License(UUID id, UUID userId, LicensePlan plan, LicenseSource source, Instant startsAt,
            UUID createdBy, Instant now) {
        this.id = id;
        this.userId = userId;
        this.plan = plan;
        this.source = source;
        this.startsAt = startsAt;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** Status at {@code now}: revoked wins, then the validity period. */
    public LicenseStatus statusAt(Instant now) {
        if (revokedAt != null) {
            return LicenseStatus.REVOKED;
        }
        if (now.isBefore(startsAt)) {
            return LicenseStatus.SCHEDULED;
        }
        if (endsAt != null && !now.isBefore(endsAt)) {
            return LicenseStatus.EXPIRED;
        }
        return LicenseStatus.ACTIVE;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public LicensePlan getPlan() { return plan; }
    public void setPlan(LicensePlan plan) { this.plan = plan; }
    public LicenseSource getSource() { return source; }
    public Integer getMaxProjects() { return maxProjects; }
    public void setMaxProjects(Integer maxProjects) { this.maxProjects = maxProjects; }
    public Instant getStartsAt() { return startsAt; }
    public void setStartsAt(Instant startsAt) { this.startsAt = startsAt; }
    public Instant getEndsAt() { return endsAt; }
    public void setEndsAt(Instant endsAt) { this.endsAt = endsAt; }
    public boolean isAutoRenew() { return autoRenew; }
    public void setAutoRenew(boolean autoRenew) { this.autoRenew = autoRenew; }
    public Instant getRevokedAt() { return revokedAt; }
    public void setRevokedAt(Instant revokedAt) { this.revokedAt = revokedAt; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getExternalRef() { return externalRef; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
