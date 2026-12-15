package it.trekkete.choreion.settings;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Single-row application configuration (id is always 1); null values mean "use the default". */
@Entity
@Table(name = "app_settings")
public class AppSettings {

    public static final short SINGLETON_ID = 1;

    @Id
    private Short id = SINGLETON_ID;

    @Column(name = "public_url")
    private String publicUrl;

    @Column(name = "guide_url")
    private String guideUrl;

    @Column(name = "session_minutes")
    private Integer sessionMinutes;

    @Column(name = "lock_ttl_seconds")
    private Integer lockTtlSeconds;

    @Column(name = "password_reset_minutes")
    private Integer passwordResetMinutes;

    @Column(name = "login_failures_per_email")
    private Integer loginFailuresPerEmail;

    @Column(name = "login_failures_per_client")
    private Integer loginFailuresPerClient;

    @Column(name = "reset_requests_per_email")
    private Integer resetRequestsPerEmail;

    @Column(name = "audio_max_mb")
    private Integer audioMaxMb;

    @Column(name = "trial_days")
    private Integer trialDays;

    @Column(name = "silver_max_projects")
    private Integer silverMaxProjects;

    @Column(name = "admin_access_days")
    private Integer adminAccessDays;

    @Column(name = "invite_days")
    private Integer inviteDays;

    @Column(name = "registration_enabled")
    private Boolean registrationEnabled;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "updated_by")
    private UUID updatedBy;

    /** The stored values (null = default). */
    public AppSettingsDto.Values values() {
        return new AppSettingsDto.Values(publicUrl, guideUrl, sessionMinutes, lockTtlSeconds, passwordResetMinutes,
                loginFailuresPerEmail, loginFailuresPerClient, resetRequestsPerEmail, audioMaxMb, trialDays, silverMaxProjects, adminAccessDays,
                inviteDays, registrationEnabled);
    }

    public void apply(AppSettingsDto.Values v, Instant now, UUID by) {
        this.publicUrl = v.publicUrl();
        this.guideUrl = v.guideUrl();
        this.sessionMinutes = v.sessionMinutes();
        this.lockTtlSeconds = v.lockTtlSeconds();
        this.passwordResetMinutes = v.passwordResetMinutes();
        this.loginFailuresPerEmail = v.loginFailuresPerEmail();
        this.loginFailuresPerClient = v.loginFailuresPerClient();
        this.resetRequestsPerEmail = v.resetRequestsPerEmail();
        this.audioMaxMb = v.audioMaxMb();
        this.trialDays = v.trialDays();
        this.silverMaxProjects = v.silverMaxProjects();
        this.adminAccessDays = v.adminAccessDays();
        this.inviteDays = v.inviteDays();
        this.registrationEnabled = v.registrationEnabled();
        this.updatedAt = now;
        this.updatedBy = by;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
