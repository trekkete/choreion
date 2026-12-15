package it.trekkete.choreion.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.IntSupplier;

import org.springframework.http.HttpStatus;

import it.trekkete.choreion.common.ApiExceptionWithDetails;

/**
 * Sliding-window limiter kept in memory (Choreion runs as a single backend instance). Each key
 * (e.g. an email or an IP address) may record at most {@code max} events in {@code window}.
 */
public class AttemptLimiter {

    private final String code;
    private final IntSupplier max;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Deque<Instant>> events = new ConcurrentHashMap<>();

    public AttemptLimiter(String code, int max, Duration window, Clock clock) {
        this(code, () -> max, window, clock);
    }

    /** With a limit read at every check (it can be changed while running). */
    public AttemptLimiter(String code, IntSupplier max, Duration window, Clock clock) {
        this.code = code;
        this.max = max;
        this.window = window;
        this.clock = clock;
    }

    /** Throws 429 if the key has already reached the limit. */
    public void check(String key) {
        Deque<Instant> recent = prune(key);
        if (recent != null && recent.size() >= max.getAsInt()) {
            long retryAfter = Math.max(1, Duration.between(Instant.now(clock), recent.peekFirst().plus(window)).toSeconds());
            throw new ApiExceptionWithDetails(HttpStatus.TOO_MANY_REQUESTS, code,
                    "Too many attempts, retry later", Map.of("retryAfterSeconds", retryAfter));
        }
    }

    public void record(String key) {
        events.compute(key, (k, deque) -> {
            Deque<Instant> d = deque == null ? new ArrayDeque<>() : deque;
            d.addLast(Instant.now(clock));
            return d;
        });
        prune(key);
    }

    public void reset(String key) {
        events.remove(key);
    }

    /** Drops expired events of every key (called periodically to bound memory). */
    public void cleanup() {
        events.keySet().forEach(this::prune);
    }

    private Deque<Instant> prune(String key) {
        Instant limit = Instant.now(clock).minus(window);
        return events.computeIfPresent(key, (k, deque) -> {
            while (!deque.isEmpty() && deque.peekFirst().isBefore(limit)) {
                deque.pollFirst();
            }
            return deque.isEmpty() ? null : deque;
        });
    }
}
