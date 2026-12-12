package it.trekkete.choreion.content;

/**
 * A point of a movement, in metres (see ProjectSettings for the coordinate system).
 *
 * @param facing optional explicit orientation in degrees (0 = facing the jury, clockwise as seen
 *               from above); null means "derived from the direction of travel".
 */
public record Position(double x, double y, Double facing) {

    public boolean isFinite() {
        return Double.isFinite(x) && Double.isFinite(y) && (facing == null || Double.isFinite(facing));
    }
}
