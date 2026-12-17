package it.trekkete.choreion.project;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import it.trekkete.choreion.content.AthleteCategory;

/**
 * Per-project settings, stored as JSON.
 *
 * <p>Field coordinates are in metres. Origin: centre of the jury-side edge; x grows to the right as
 * seen by the jury, y grows away from the jury towards the back of the square. The centre axis is
 * x = 0; the 6-metre line is at y = fieldDepth - 6.
 */
public record ProjectSettings(
        @DecimalMin("5") @DecimalMax("200") double fieldWidth,
        @DecimalMin("5") @DecimalMax("200") double fieldDepth,
        @DecimalMin("0.05") @DecimalMax("10") double snapStep,
        boolean gridVisible,
        @DecimalMin("0.5") @DecimalMax("20") double gridSize,
        @NotNull Map<AthleteCategory, String> categoryColors,
        @Size(max = 50) List<@Valid CustomFormation> customFormations) {

    /** A formation drawn by the editors (#101): places relative to their centre, in metres. */
    public record CustomFormation(
            @NotBlank @Size(max = 64) String id,
            @NotBlank @Size(max = 80) String name,
            @NotNull @Size(min = 1, max = 200) List<@NotNull @Valid Place> points) {
    }

    public record Place(@DecimalMin("-200") @DecimalMax("200") double x,
            @DecimalMin("-200") @DecimalMax("200") double y) {
    }

    public static final double SIX_METRE_LINE_FROM_BACK = 6.0;

    public static ProjectSettings defaults() {
        Map<AthleteCategory, String> colors = new EnumMap<>(AthleteCategory.class);
        colors.put(AthleteCategory.FLAG_BEARER, "#F2C744");
        colors.put(AthleteCategory.WIND, "#F07F2C");
        colors.put(AthleteCategory.PERCUSSION, "#1FB36A");
        return new ProjectSettings(28, 22, 0.5, true, 2.5, colors, List.of());
    }

    /** Fills missing category colours with defaults; no custom formations = empty list. */
    public ProjectSettings normalized() {
        Map<AthleteCategory, String> colors = new EnumMap<>(defaults().categoryColors());
        if (categoryColors != null) {
            categoryColors.forEach((category, color) -> {
                if (color != null && color.matches("#[0-9a-fA-F]{6}")) {
                    colors.put(category, color.toUpperCase());
                }
            });
        }
        return new ProjectSettings(fieldWidth, fieldDepth, snapStep, gridVisible, gridSize, colors,
                customFormations == null ? List.of() : List.copyOf(customFormations));
    }
}
