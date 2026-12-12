package it.trekkete.choreion.document;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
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

    public static final int SCHEMA_VERSION = 1;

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
            @NotNull @DecimalMin("0") @DecimalMax("99999.99") BigDecimal durationSeconds,
            MeritClass meritClassOverride,
            boolean flagBearersInvolved,
            @NotNull List<@NotNull @Valid ChoreographyDoc> choreographies) {
    }

    public record ChoreographyDoc(
            @NotNull UUID id,
            @NotBlank @Size(max = 200) String name,
            @Min(1) @Max(10000) int startStep,
            @Min(1) @Max(1000) int lengthSteps,
            @NotNull Pace windPace,
            @NotNull Pace percussionPace,
            @NotNull Pace flagBearerPace,
            @NotNull List<@NotNull @Valid MovementDoc> movements) {
    }

    public record MovementDoc(
            @NotNull UUID athleteId,
            @NotNull @Size(min = 2, max = 4001) List<@NotNull Position> positions) {
    }
}
