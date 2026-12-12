package it.trekkete.choreion.content;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** DTOs and request bodies of the project content API. */
public final class ContentDtos {

    private ContentDtos() {
    }

    public record AthleteDto(UUID id, String name, String initial, AthleteCategory category, int sortOrder) {
        public static AthleteDto of(Athlete a) {
            return new AthleteDto(a.getId(), a.getName(), a.getInitial(), a.getCategory(), a.getSortOrder());
        }
    }

    public record AthleteRequest(
            @NotBlank @Size(max = 200) String name,
            @NotBlank @Size(max = 2) String initial,
            @NotNull AthleteCategory category,
            Integer sortOrder) {
    }

    /** {@code durationSeconds} is derived from {@code lengthSteps} and {@code bpm} (D69). */
    public record PieceDto(UUID id, String name, int sortOrder, PieceSection section, int bpm,
            int lengthSteps, List<TempoChange> tempoChanges, BigDecimal durationSeconds, MeritClass meritClass,
            MeritClass computedMeritClass,
            MeritClass meritClassOverride, boolean flagBearersInvolved) {
        public static PieceDto of(Piece p) {
            return new PieceDto(p.getId(), p.getName(), p.getSortOrder(), p.getSection(), p.getBpm(),
                    p.getLengthSteps(), p.getTempoChanges(), p.getDurationSeconds(), p.getEffectiveMeritClass(),
                    p.getComputedMeritClass(),
                    p.getMeritClassOverride(), p.isFlagBearersInvolved());
        }
    }

    public record PieceRequest(
            @NotBlank @Size(max = 200) String name,
            @NotNull PieceSection section,
            @Min(20) @Max(400) int bpm,
            @Min(1) @Max(10000) int lengthSteps,
            List<@NotNull TempoChange> tempoChanges,
            MeritClass meritClassOverride,
            boolean flagBearersInvolved) {
    }

    public record ReorderRequest(@NotEmpty List<@NotNull UUID> ids) {
    }

    /**
     * @param number the "progressivo": 1-based position in the piece, ordered by start step
     */
    public record ChoreographyDto(UUID id, UUID pieceId, int number, String name, int startStep,
            int lengthSteps, Pace windPace, Pace percussionPace, Pace flagBearerPace) {
        public static ChoreographyDto of(Choreography c, int number) {
            return new ChoreographyDto(c.getId(), c.getPieceId(), number, c.getName(), c.getStartStep(),
                    c.getLengthSteps(), c.getWindPace(), c.getPercussionPace(), c.getFlagBearerPace());
        }
    }

    /** Paces are optional on creation (defaults from the piece section, D16). */
    public record ChoreographyRequest(
            @NotBlank @Size(max = 200) String name,
            @Min(1) @Max(10000) int startStep,
            @Min(1) @Max(1000) int lengthSteps,
            Pace windPace,
            Pace percussionPace,
            Pace flagBearerPace) {
    }

    public record MovementDto(UUID athleteId, List<Position> positions) {
    }

    public record MovementRequest(@NotNull @Size(min = 2, max = 4001) List<@NotNull Position> positions) {
    }

    public record MovementsRequest(@NotEmpty List<@Valid MovementEntry> movements) {
    }

    public record MovementEntry(@NotNull UUID athleteId,
            @NotNull @Size(min = 2, max = 4001) List<@NotNull Position> positions) {
    }
}
