package it.trekkete.choreion.license;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class LicenseDtos {

    private LicenseDtos() {
    }

    /**
     * @param maxProjects effective number of projects the license allows (null = unlimited)
     * @param maxProjectsOverride value set on the license (null = default of the plan)
     */
    public record LicenseDto(UUID id, UUID userId, String userEmail, String userFullName, LicensePlan plan,
            LicenseSource source, LicenseStatus status, Integer maxProjects, Integer maxProjectsOverride,
            Instant startsAt, Instant endsAt, boolean autoRenew, Instant revokedAt, String note,
            Instant createdAt) {
    }

    /** Manual license assigned by an admin. Without {@code endsAt} a trial lasts the configured days. */
    public record CreateRequest(
            @NotNull UUID userId,
            @NotNull LicensePlan plan,
            Instant startsAt,
            Instant endsAt,
            @Min(0) @Max(10000) Integer maxProjects,
            @Size(max = 500) String note) {
    }

    public record UpdateRequest(
            @NotNull LicensePlan plan,
            @NotNull Instant startsAt,
            Instant endsAt,
            @Min(0) @Max(10000) Integer maxProjects,
            @Size(max = 500) String note) {
    }

    /** Current licensing settings, shown in the admin page. */
    public record SettingsDto(int trialDays, int silverMaxProjects) {
    }

    /** What a user may do now: the best of their active licenses (null maxProjects = unlimited). */
    public record EntitlementDto(LicensePlan plan, Integer maxProjects, Instant endsAt) {
    }
}
