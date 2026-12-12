package it.trekkete.choreion.security;

import java.time.Clock;
import java.time.Duration;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Brute-force and abuse protection: failed logins per email and per client address, and password
 * reset emails per address.
 */
@Component
public class RateLimits {

    public static final int LOGIN_FAILURES_PER_EMAIL = 5;
    public static final int LOGIN_FAILURES_PER_CLIENT = 20;
    public static final int RESET_REQUESTS_PER_EMAIL = 3;

    private final AttemptLimiter loginByEmail;
    private final AttemptLimiter loginByClient;
    private final AttemptLimiter resetByEmail;

    public RateLimits(Clock clock) {
        Duration quarter = Duration.ofMinutes(15);
        this.loginByEmail = new AttemptLimiter("too_many_attempts", LOGIN_FAILURES_PER_EMAIL, quarter, clock);
        this.loginByClient = new AttemptLimiter("too_many_attempts", LOGIN_FAILURES_PER_CLIENT, quarter, clock);
        this.resetByEmail = new AttemptLimiter("too_many_attempts", RESET_REQUESTS_PER_EMAIL, Duration.ofHours(1), clock);
    }

    public void checkLogin(String email, String client) {
        loginByEmail.check(email);
        loginByClient.check(client);
    }

    public void loginFailed(String email, String client) {
        loginByEmail.record(email);
        loginByClient.record(client);
    }

    public void loginSucceeded(String email) {
        loginByEmail.reset(email);
    }

    public void checkAndRecordReset(String email) {
        resetByEmail.check(email);
        resetByEmail.record(email);
    }

    @Scheduled(fixedDelay = 600_000)
    public void cleanup() {
        loginByEmail.cleanup();
        loginByClient.cleanup();
        resetByEmail.cleanup();
    }
}
