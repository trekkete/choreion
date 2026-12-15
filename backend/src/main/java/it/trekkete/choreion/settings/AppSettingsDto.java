package it.trekkete.choreion.settings;

import java.time.Instant;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Application configuration as exchanged with the admin page. */
public final class AppSettingsDto {

    private AppSettingsDto() {
    }

    private static final String URL = "^https?://[^\\s]+$";

    /**
     * One value per setting. In a request null means "back to the default"; in {@code effective}
     * every value is set (except an unconfigured guide URL).
     */
    public record Values(
            @Pattern(regexp = URL, message = "must be an http(s) URL") @Size(max = 500) String publicUrl,
            @Pattern(regexp = URL, message = "must be an http(s) URL") @Size(max = 500) String guideUrl,
            @Min(15) @Max(43200) Integer sessionMinutes,
            @Min(30) @Max(3600) Integer lockTtlSeconds,
            @Min(10) @Max(10080) Integer passwordResetMinutes,
            @Min(3) @Max(100) Integer loginFailuresPerEmail,
            @Min(5) @Max(1000) Integer loginFailuresPerClient,
            @Min(1) @Max(20) Integer resetRequestsPerEmail,
            @Min(1) @Max(45) Integer audioMaxMb,
            @Min(1) @Max(365) Integer trialDays,
            @Min(1) @Max(100) Integer silverMaxProjects,
            @Min(1) @Max(90) Integer adminAccessDays,
            @Min(1) @Max(90) Integer inviteDays,
            Boolean registrationEnabled) {
    }

    /**
     * {@code stored}: what the administrator set (null = default); {@code defaults}: the value used
     * when not set (environment variable or built-in); {@code effective}: what is in use.
     */
    public record Response(Values stored, Values defaults, Values effective, Instant updatedAt) {
    }
}
