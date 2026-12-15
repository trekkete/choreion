package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.support.IntegrationTest;

class RateLimitIntegrationTests extends IntegrationTest {

    @Test
    void loginIsBlockedAfterRepeatedFailures() throws Exception {
        TestUser user = createUser("USER");
        for (int i = 0; i < AppSettingsService.DEFAULT_LOGIN_FAILURES_PER_EMAIL; i++) {
            Response r = post("/api/auth/login", null, Map.of("email", user.email(), "password", "wrong-password"));
            assertThat(r.status()).isEqualTo(401);
        }
        Response blocked = post("/api/auth/login", null, Map.of("email", user.email(), "password", "password-123"));
        assertThat(blocked.status()).isEqualTo(429);
        assertThat(blocked.code()).isEqualTo("too_many_attempts");
        assertThat(blocked.json().path("retryAfterSeconds").asLong()).isPositive();
    }

    @Test
    void successfulLoginClearsTheFailures() throws Exception {
        TestUser user = createUser("USER");
        for (int i = 0; i < AppSettingsService.DEFAULT_LOGIN_FAILURES_PER_EMAIL - 1; i++) {
            post("/api/auth/login", null, Map.of("email", user.email(), "password", "wrong-password"));
        }
        assertThat(login(user.email(), "password-123")).isNotBlank();
        Response afterReset = post("/api/auth/login", null, Map.of("email", user.email(), "password", "wrong-password"));
        assertThat(afterReset.status()).isEqualTo(401);
    }

    @Test
    void passwordResetRequestsAreLimitedPerEmail() throws Exception {
        String email = unique("reset") + "@test.local";
        for (int i = 0; i < AppSettingsService.DEFAULT_RESET_REQUESTS_PER_EMAIL; i++) {
            assertThat(post("/api/auth/password-reset/request", null, Map.of("email", email)).status()).isEqualTo(202);
        }
        Response blocked = post("/api/auth/password-reset/request", null, Map.of("email", email));
        assertThat(blocked.status()).isEqualTo(429);
    }
}
