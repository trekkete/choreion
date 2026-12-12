package it.trekkete.choreion.content;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * A point of a movement, in metres (see ProjectSettings for the coordinate system).
 *
 * @param facing optional explicit orientation in degrees (0 = facing the jury, clockwise as seen
 *               from above); null means "derived from the direction of travel".
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Position(double x, double y, Double facing) {

    /** Not a JSON property: without @JsonIgnore Jackson would serialize it as "finite". */
    @JsonIgnore
    public boolean isFinite() {
        return Double.isFinite(x) && Double.isFinite(y) && (facing == null || Double.isFinite(facing));
    }
}
