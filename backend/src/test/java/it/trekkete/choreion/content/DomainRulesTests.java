package it.trekkete.choreion.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;

class DomainRulesTests {

    @Test
    void slowStepsMapToFastSteps() {
        // "10 passi lenti, cioè 19 veloci" (D35/D40)
        assertThat(Pace.SLOW.stepsFor(10)).isEqualTo(10);
        assertThat(Pace.FAST.stepsFor(10)).isEqualTo(19);
        assertThat(Pace.FAST.stepsFor(1)).isEqualTo(1);
        assertThat(Pace.SLOW.positionsFor(10)).isEqualTo(11);
        assertThat(Pace.FAST.positionsFor(10)).isEqualTo(20);
    }

    @Test
    void meritClassesFollowRevision34() {
        assertThat(MeritClass.fromDuration(new BigDecimal("5.99"))).isNull();
        assertThat(MeritClass.fromDuration(new BigDecimal("6.00"))).isEqualTo(MeritClass.E);
        assertThat(MeritClass.fromDuration(new BigDecimal("8.99"))).isEqualTo(MeritClass.E);
        assertThat(MeritClass.fromDuration(new BigDecimal("9.00"))).isEqualTo(MeritClass.D);
        assertThat(MeritClass.fromDuration(new BigDecimal("11.99"))).isEqualTo(MeritClass.D);
        assertThat(MeritClass.fromDuration(new BigDecimal("12.00"))).isEqualTo(MeritClass.C);
        assertThat(MeritClass.fromDuration(new BigDecimal("15.49"))).isEqualTo(MeritClass.C);
        assertThat(MeritClass.fromDuration(new BigDecimal("15.50"))).isEqualTo(MeritClass.B);
        assertThat(MeritClass.fromDuration(new BigDecimal("21.49"))).isEqualTo(MeritClass.B);
        assertThat(MeritClass.fromDuration(new BigDecimal("21.50"))).isEqualTo(MeritClass.A);
        // No AA class any more.
        assertThat(MeritClass.fromDuration(new BigDecimal("45"))).isEqualTo(MeritClass.A);
    }

    @Test
    void choreographiesOverlapOnSharedSlowSteps() {
        Choreography a = choreography(1, 10);
        assertThat(a.overlaps(choreography(10, 3))).isTrue();
        assertThat(a.overlaps(choreography(11, 3))).isFalse();
        assertThat(choreography(15, 20).overlaps(a)).isFalse();
    }

    @Test
    void resamplingKeepsEndpointsAndSpacing() {
        List<Position> path = List.of(new Position(0, 0, null), new Position(3, 0, null), new Position(3, 4, 90.0));
        List<Position> resampled = PathResampler.resample(path, 8);
        assertThat(resampled).hasSize(8);
        assertThat(resampled.getFirst()).isEqualTo(new Position(0, 0, null));
        assertThat(resampled.getLast()).isEqualTo(new Position(3, 4, 90.0));
        // Total length 7 split into 7 equal segments of 1 m.
        for (int i = 1; i < resampled.size(); i++) {
            Position p = resampled.get(i - 1);
            Position q = resampled.get(i);
            assertThat(Math.hypot(q.x() - p.x(), q.y() - p.y())).isCloseTo(1.0, within(1e-9));
        }
    }

    @Test
    void resamplingAStillPathStaysStill() {
        List<Position> resampled = PathResampler.resample(List.of(new Position(1, 1, null), new Position(1, 1, null)), 4);
        assertThat(resampled).allMatch(p -> p.x() == 1 && p.y() == 1);
    }

    private static Choreography choreography(int start, int length) {
        Choreography c = new Choreography(java.util.UUID.randomUUID(), java.util.UUID.randomUUID());
        c.setStartStep(start);
        c.setLengthSteps(length);
        return c;
    }
}
