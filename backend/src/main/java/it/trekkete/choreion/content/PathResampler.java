package it.trekkete.choreion.content;

import java.util.ArrayList;
import java.util.List;

/**
 * Resamples a path to a different number of equally spaced points (by arc length), keeping the
 * first and last point. Used when a choreography's length or pace changes, and by the freehand
 * drawing tool on the frontend (same algorithm).
 */
public final class PathResampler {

    private PathResampler() {
    }

    public static List<Position> resample(List<Position> path, int count) {
        if (count < 2) {
            throw new IllegalArgumentException("count must be >= 2");
        }
        if (path.isEmpty()) {
            return List.of();
        }
        Position first = path.getFirst();
        Position last = path.getLast();
        double[] cumulative = new double[path.size()];
        for (int i = 1; i < path.size(); i++) {
            cumulative[i] = cumulative[i - 1] + distance(path.get(i - 1), path.get(i));
        }
        double total = cumulative[path.size() - 1];
        List<Position> result = new ArrayList<>(count);
        result.add(new Position(first.x(), first.y(), first.facing()));
        int segment = 1;
        for (int k = 1; k < count - 1; k++) {
            if (total == 0) {
                result.add(new Position(first.x(), first.y(), null));
                continue;
            }
            double target = total * k / (count - 1);
            while (segment < path.size() - 1 && cumulative[segment] < target) {
                segment++;
            }
            Position a = path.get(segment - 1);
            Position b = path.get(segment);
            double length = cumulative[segment] - cumulative[segment - 1];
            double t = length == 0 ? 0 : (target - cumulative[segment - 1]) / length;
            result.add(new Position(a.x() + (b.x() - a.x()) * t, a.y() + (b.y() - a.y()) * t, null));
        }
        result.add(new Position(last.x(), last.y(), last.facing()));
        return result;
    }

    private static double distance(Position a, Position b) {
        return Math.hypot(b.x() - a.x(), b.y() - a.y());
    }
}
