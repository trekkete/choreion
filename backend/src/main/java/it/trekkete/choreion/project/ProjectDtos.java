package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import it.trekkete.choreion.user.Role;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record ProjectDto(UUID id, String name, String description, ProjectSettings settings,
            Instant createdAt, Instant updatedAt, ProjectAccess.Level access) {
    }

    public record ProjectRequest(@NotBlank @Size(max = 200) String name, @Size(max = 5000) String description) {
    }

    public record SettingsRequest(@NotNull @Valid ProjectSettings settings) {
    }

    public record MemberDto(UUID userId, String email, String fullName, Role role, boolean enabled,
            UUID athleteId) {
    }

    public record MappingRequest(@NotNull UUID athleteId) {
    }

    public record MyAthleteDto(UUID athleteId) {
    }
}
