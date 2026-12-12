package it.trekkete.choreion.content;

import java.util.List;

import it.trekkete.choreion.common.ApiException;

/** Beat ↔ seconds conversion with tempo changes (D72); mirrors frontend/src/domain/tempo.ts. */
public final class TempoMap {

    public static final int MAX_CHANGES = 200;

    private TempoMap() {
    }

    /** Seconds from timeline beat 0 to {@code beat}. */
    public static double seconds(int baseBpm, List<TempoChange> changes, double beat) {
        double total = 0;
        double from = 0;
        int bpm = baseBpm;
        for (TempoChange change : changes) {
            if (change.beat() >= beat) {
                break;
            }
            total += (change.beat() - from) * 60.0 / bpm;
            from = change.beat();
            bpm = change.bpm();
        }
        return total + (beat - from) * 60.0 / bpm;
    }

    /** Throws 400 unless beats are positive and strictly ascending and BPM are in range. */
    public static void validate(List<TempoChange> changes) {
        if (changes.size() > MAX_CHANGES) {
            throw ApiException.badRequest("invalid_tempo_changes", "Too many tempo changes");
        }
        double previous = 0;
        for (TempoChange change : changes) {
            if (!Double.isFinite(change.beat()) || change.beat() <= previous) {
                throw ApiException.badRequest("invalid_tempo_changes",
                        "Tempo changes must have positive, strictly increasing beats");
            }
            if (change.bpm() < 20 || change.bpm() > 400) {
                throw ApiException.badRequest("invalid_tempo_changes", "BPM must be between 20 and 400");
            }
            previous = change.beat();
        }
    }
}
