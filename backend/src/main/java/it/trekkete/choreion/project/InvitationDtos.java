package it.trekkete.choreion.project;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public final class InvitationDtos {

    private InvitationDtos() {
    }

    /** ATHLETE links need {@code athleteId}; EDITOR links have none. */
    public record CreateRequest(@NotNull ProjectRole role, UUID athleteId) {
    }

    public record InvitationDto(UUID id, ProjectRole role, UUID athleteId, String athleteName, String createdBy,
            Instant createdAt, Instant expiresAt, Invitation.Status status, String usedBy, Instant usedAt) {
    }

    /** The link is returned only here: the server keeps only its hash. */
    public record CreatedDto(InvitationDto invitation, String link) {
    }

    /** Why a link cannot be accepted, or VALID. */
    public enum PreviewState { VALID, USED, EXPIRED, REVOKED, ATHLETE_TAKEN, UNAVAILABLE }

    /** What the person sees before accepting (also without an account). */
    public record PreviewDto(PreviewState state, String projectName, String ownerName, ProjectRole role,
            String athleteName, Instant expiresAt) {
    }

    public record AcceptedDto(UUID projectId) {
    }
}
