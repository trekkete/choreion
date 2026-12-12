package it.trekkete.choreion.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.common.ApiException;

class TempoMapTests {

    @Test
    void constantTempo() {
        assertThat(TempoMap.seconds(120, List.of(), 34)).isEqualTo(17.0);
    }

    @Test
    void sepolSlowsDownFromSlowStep16() {
        // 175 BPM, 80 BPM from beat 31 (slow step 16): 21 slow steps = 42 beats.
        List<TempoChange> changes = List.of(new TempoChange(31, 80));
        double seconds = TempoMap.seconds(175, changes, 42);
        assertThat(seconds).isCloseTo(31 * 60.0 / 175 + 11 * 60.0 / 80, org.assertj.core.data.Offset.offset(1e-9));
        assertThat(Piece.durationOf(21, 175, changes)).hasToString("18.88");
        assertThat(Piece.durationOf(21, 175, List.of())).hasToString("14.40");
    }

    @Test
    void rejectsInvalidChanges() {
        assertThatThrownBy(() -> TempoMap.validate(List.of(new TempoChange(10, 80), new TempoChange(5, 90))))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> TempoMap.validate(List.of(new TempoChange(0, 80)))).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> TempoMap.validate(List.of(new TempoChange(4, 500)))).isInstanceOf(ApiException.class);
    }
}
