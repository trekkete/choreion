package it.trekkete.choreion.security;

import java.time.Clock;
import java.time.Duration;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import it.trekkete.choreion.settings.AppSettingsService;

/**
 * Brute-force and abuse protection: failed logins per email and per client address, and password
 * reset emails per address.
 */
@Component
public class RateLimits {

    private final AttemptLimiter loginByEmail;
    private final AttemptLimiter loginByClient;
    private final AttemptLimiter resetByEmail;
    private final AttemptLimiter registerByClient;
    private final AttemptLimiter verificationByEmail;

    /** Registrations from the same address in an hour (#94): a team may sign up from the same network. */
    public static final int REGISTRATIONS_PER_CLIENT = 20;

    /** The limits come from the Configuration page (AppSettingsService) and apply immediately. */
    public RateLimits(AppSettingsService settings, Clock clock) {
        Duration quarter = Duration.ofMinutes(15);
        this.loginByEmail = new AttemptLimiter("too_many_attempts", settings::loginFailuresPerEmail, quarter, clock);
        this.loginByClient = new AttemptLimiter("too_many_attempts", settings::loginFailuresPerClient, quarter, clock);
        this.resetByEmail = new AttemptLimiter("too_many_attempts", settings::resetRequestsPerEmail,
                Duration.ofHours(1), clock);
        this.registerByClient = new AttemptLimiter("too_many_attempts", () -> REGISTRATIONS_PER_CLIENT,
                Duration.ofHours(1), clock);
        this.verificationByEmail = new AttemptLimiter("too_many_attempts", settings::resetRequestsPerEmail,
                Duration.ofHours(1), clock);
    }

    public void checkAndRecordRegistration(String client) {
        registerByClient.check(client);
        registerByClient.record(client);
    }

    public void checkAndRecordVerification(String email) {
        verificationByEmail.check(email);
        verificationByEmail.record(email);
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
        registerByClient.cleanup();
        verificationByEmail.cleanup();
    }
}
