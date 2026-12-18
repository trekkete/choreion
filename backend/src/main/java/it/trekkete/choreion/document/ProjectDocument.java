package it.trekkete.choreion.document;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import it.trekkete.choreion.content.AthleteCategory;
import it.trekkete.choreion.content.MeritClass;
import it.trekkete.choreion.content.Pace;
import it.trekkete.choreion.content.PieceSection;
import it.trekkete.choreion.content.Position;
import it.trekkete.choreion.content.TempoChange;
import it.trekkete.choreion.project.ProjectSettings;

/**
 * The whole content of a project: the {@code project.json} of a .choreion file, the body of
 * snapshots and of the "full project" endpoint. Users, memberships and mappings are NOT part of it
 * (decision D22). See docs/file-format.md. Schema version: {@link #SCHEMA_VERSION}.
 */
public record ProjectDocument(
        @NotNull @Valid ProjectInfo project,
        @NotNull List<@NotNull @Valid AthleteDoc> athletes,
        @NotNull List<@NotNull @Valid PieceDoc> pieces) {

    /**
     * 2: pieces have {@code lengthSteps} instead of {@code durationSeconds} (D69).
     * 3: pieces have {@code tempoChanges} (D72), {@code audioOffsetMs} and {@code audio} (D73).
     */
    public static final int SCHEMA_VERSION = 3;

    /** Only what everyone may see: no drafts (#108). Used for files and named versions. */
    public ProjectDocument withoutDrafts() {
        return new ProjectDocument(project, athletes, pieces.stream().filter(p -> !p.draft())
                .map(p -> p.with(p.choreographies().stream().filter(c -> !c.draft()).toList(), false, null))
                .toList());
    }

    public record ProjectInfo(
            @NotNull UUID id,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 5000) String description,
            @NotNull @Valid ProjectSettings settings) {
    }

    public record AthleteDoc(
            @NotNull UUID id,
            @NotBlank @Size(max = 200) String name,
            @NotBlank @Size(max = 2) String initial,
            @NotNull AthleteCategory category,
            int sortOrder) {
    }

    public record PieceDoc(
            @NotNull UUID id,
            @NotBlank @Size(max = 200) String name,
            int sortOrder,
            @NotNull PieceSection section,
            @Min(20) @Max(400) int bpm,
            @Min(1) @Max(10000) int lengthSteps,
            List<@NotNull TempoChange> tempoChanges,
            MeritClass meritClassOverride,
            boolean flagBearersInvolved,
            @NotNull List<@NotNull @Valid ChoreographyDoc> choreographies,
            @Min(-10000) @Max(10000) int audioOffsetMs,
            @Valid AudioRef audio,
            boolean draft,
            java.time.Instant publishedAt,
            boolean inProgress,
            List<CarryDoc> carry) {

        /** Documents saved before schema 3 (named versions) have no tempo changes. */
        public PieceDoc {
            tempoChanges = tempoChanges == null ? List.of() : tempoChanges;
        }

        /** Same piece with other choreographies (and the given in-progress state, for athletes). */
        public PieceDoc with(List<ChoreographyDoc> list, boolean progress, List<CarryDoc> carried) {
            // For athletes a piece in progress is only "in progress": whether it is a draft itself is not said.
            return new PieceDoc(id, name, sortOrder, section, bpm, lengthSteps, tempoChanges, meritClassOverride,
                    flagBearersInvolved, list, audioOffsetMs, audio, !progress && draft, progress ? null : publishedAt,
                    progress, carried);
        }
    }

    /**
     * Where an athlete is at the end of a piece that athletes cannot see yet (#108): the next
     * published piece starts from there.
     */
    public record CarryDoc(@NotNull UUID athleteId, @NotNull Position position) {
    }

    /** Audio of a piece: the bytes are the archive entry {@code path} (D73). */
    public record AudioRef(
            @NotBlank @Size(max = 300) String path,
            @NotBlank @Size(max = 255) String fileName,
            @NotBlank @Size(max = 100) String mime) {
    }

    public record ChoreographyDoc(
            @NotNull UUID id,
            @NotBlank @Size(max = 200) String name,
            @Min(1) @Max(10000) int startStep,
            @Min(1) @Max(1000) int lengthSteps,
            @NotNull Pace windPace,
            @NotNull Pace percussionPace,
            @NotNull Pace flagBearerPace,
            @NotNull List<@NotNull @Valid MovementDoc> movements,
            boolean draft,
            java.time.Instant publishedAt) {
    }

    public record MovementDoc(
            @NotNull UUID athleteId,
            @NotNull @Size(min = 2, max = 4001) List<@NotNull Position> positions) {
    }
}
