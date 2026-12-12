package it.trekkete.choreion.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.common.ApiException;

class AttemptLimiterTests {

    /** A clock that tests can move forward. */
    static final class MutableClock extends Clock {
        Instant now = Instant.parse("2026-12-12T10:00:00Z");

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @Test
    void blocksAfterTheLimitUntilTheWindowPasses() {
        MutableClock clock = new MutableClock();
        AttemptLimiter limiter = new AttemptLimiter("too_many_attempts", 3, Duration.ofMinutes(15), clock);
        for (int i = 0; i < 3; i++) {
            limiter.check("k");
            limiter.record("k");
        }
        assertThatThrownBy(() -> limiter.check("k")).isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "too_many_attempts");
        assertThatCode(() -> limiter.check("other")).doesNotThrowAnyException();

        clock.now = clock.now.plus(Duration.ofMinutes(16));
        assertThatCode(() -> limiter.check("k")).doesNotThrowAnyException();
    }

    @Test
    void resetClearsTheKey() {
        AttemptLimiter limiter = new AttemptLimiter("too_many_attempts", 1, Duration.ofMinutes(15), new MutableClock());
        limiter.record("k");
        limiter.reset("k");
        assertThatCode(() -> limiter.check("k")).doesNotThrowAnyException();
    }
}
