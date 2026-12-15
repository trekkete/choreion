package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    /**
     * {@code role}: the user's role in the project (#91); {@code adminAccessUntil}: end of an
     * approved admin access (role ADMIN), else null; {@code blocked}: why the project is read-only
     * (#92), else null; {@code parked}: set aside by the owner; {@code filesAllowed}: export and
     * replace from a .choreion file (not in the owner's trial).
     */
    public record ProjectDto(UUID id, String name, String description, ProjectSettings settings,
            Instant createdAt, Instant updatedAt, ProjectAccess.Level access, ProjectRole role, OwnerDto owner,
            Instant adminAccessUntil, int pendingAccessRequests, BlockReason blocked, boolean parked,
            boolean filesAllowed) {
    }

    public record ParkedRequest(boolean parked) {
    }

    /**
     * The user's plan (#92): best active license ({@code plan} null = none), how many projects
     * they own and how many are active, and what they may do now.
     */
    public record PlanDto(it.trekkete.choreion.license.LicensePlan plan, Integer maxProjects, Instant endsAt,
            long ownedProjects, long activeProjects, boolean canCreate, boolean canImport, boolean overLimit,
            boolean trialAvailable) {
    }

    public record OwnerDto(UUID id, String fullName, String email) {
    }

    public record ProjectRequest(@NotBlank @Size(max = 200) String name, @Size(max = 5000) String description) {
    }

    public record SettingsRequest(@NotNull @Valid ProjectSettings settings) {
    }

    /** A person with a role in the project: the owner (role OWNER) first, then the members. */
    public record MemberDto(UUID userId, String email, String fullName, ProjectRole role, boolean enabled,
            UUID athleteId) {
    }

    /** Adds an existing account to the project (owner only). Role EDITOR or ATHLETE. */
    public record AddMemberRequest(@NotBlank @Email @Size(max = 320) String email, @NotNull ProjectRole role) {
    }

    public record MemberRoleRequest(@NotNull ProjectRole role) {
    }

    public record MappingRequest(@NotNull UUID athleteId) {
    }

    public record MyAthleteDto(UUID athleteId) {
    }

    // ---------------------------------------------------------------- admin access (D89)

    public record AccessRequestBody(@NotBlank @Size(max = 500) String reason) {
    }

    public record AccessRequestDto(UUID id, UUID projectId, UUID adminId, String adminName, String reason,
            AccessRequestStatus status, Instant requestedAt, Instant decidedAt, Instant expiresAt, boolean active) {
    }

    public record AccessLogDto(Instant at, ProjectAccessLogEntry.Action action, String userName) {
    }

    /** The owner's view of admin accesses to their project. */
    public record AccessOverviewDto(java.util.List<AccessRequestDto> requests, java.util.List<AccessLogDto> log,
            int approvalDays) {
    }

    /** A project as listed to admins: no content, only who owns it and the admin's access. */
    public record AdminProjectDto(UUID id, String name, OwnerDto owner, Instant createdAt, Instant updatedAt,
            int members, ProjectRole myRole, AccessRequestDto myRequest) {
    }
}
