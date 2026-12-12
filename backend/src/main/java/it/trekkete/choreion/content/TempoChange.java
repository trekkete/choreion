package it.trekkete.choreion.content;

/**
 * A tempo change inside a piece (D72): from timeline {@code beat} (fast beats, 0 = start position,
 * slow step k on beat 2k − 1) the piece goes at {@code bpm}.
 */
public record TempoChange(double beat, int bpm) {
}
