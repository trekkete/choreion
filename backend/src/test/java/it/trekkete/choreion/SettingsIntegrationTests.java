package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

/**
 * Configuration page (#51). The database is shared with the other test classes: every test puts
 * the defaults back.
 */
class SettingsIntegrationTests extends IntegrationTest {

    @AfterEach
    void restoreDefaults() throws Exception {
        assertThat(put("/api/admin/settings", adminToken(), new HashMap<>()).status()).isEqualTo(200);
    }

    @Test
    void onlyAdminsSeeAndChangeTheConfiguration() throws Exception {
        TestUser editor = createUser("EDITOR");
        assertThat(get("/api/admin/settings", editor.token()).status()).isEqualTo(403);
        assertThat(put("/api/admin/settings", editor.token(), Map.of("sessionMinutes", 60)).status()).isEqualTo(403);
    }

    @Test
    void showsDefaultsFromTheEnvironmentAndStoresOverrides() throws Exception {
        String admin = adminToken();
        Response before = get("/api/admin/settings", admin);
        assertThat(before.status()).isEqualTo(200);
        // application-test.yml: public-url http://choreion.test, guide-url https://docs.choreion.test/
        assertThat(before.json().path("defaults").path("publicUrl").asString()).isEqualTo("http://choreion.test");
        assertThat(before.json().path("effective").path("guideUrl").asString()).isEqualTo("https://docs.choreion.test");
        assertThat(before.json().path("effective").path("audioMaxMb").asInt()).isEqualTo(20);
        assertThat(before.json().path("stored").path("sessionMinutes").isNull()).isTrue();

        Response saved = put("/api/admin/settings", admin, Map.of(
                "guideUrl", "https://guida.example.org/", "sessionMinutes", 90, "lockTtlSeconds", 300));
        assertThat(saved.status()).isEqualTo(200);
        assertThat(saved.json().path("stored").path("guideUrl").asString()).isEqualTo("https://guida.example.org");
        assertThat(saved.json().path("effective").path("lockTtlSeconds").asInt()).isEqualTo(300);
        assertThat(saved.json().path("effective").path("publicUrl").asString()).isEqualTo("http://choreion.test");

        // Applied immediately: the public system info and the length of new sessions.
        assertThat(get("/api/system/info", null).json().path("guideUrl").asString())
                .isEqualTo("https://guida.example.org");
        Response login = post("/api/auth/login", null, Map.of("email", ADMIN_EMAIL, "password", ADMIN_PASSWORD));
        java.time.Instant expires = java.time.Instant.parse(login.json().path("expiresAt").asString());
        assertThat(expires).isBetween(java.time.Instant.now().plusSeconds(89 * 60),
                java.time.Instant.now().plusSeconds(91 * 60));
    }

    @Test
    void rejectsInvalidValues() throws Exception {
        String admin = adminToken();
        assertThat(put("/api/admin/settings", admin, Map.of("publicUrl", "not a url")).status()).isEqualTo(400);
        assertThat(put("/api/admin/settings", admin, Map.of("lockTtlSeconds", 5)).status()).isEqualTo(400);
        assertThat(put("/api/admin/settings", admin, Map.of("audioMaxMb", 500)).status()).isEqualTo(400);
    }

    @Test
    void loginLimitFollowsTheConfiguration() throws Exception {
        assertThat(put("/api/admin/settings", adminToken(), Map.of("loginFailuresPerEmail", 3)).status())
                .isEqualTo(200);
        TestUser user = createUser("USER");
        for (int i = 0; i < 3; i++) {
            assertThat(post("/api/auth/login", null, Map.of("email", user.email(), "password", "wrong")).status())
                    .isEqualTo(401);
        }
        assertThat(post("/api/auth/login", null, Map.of("email", user.email(), "password", "password-123")).status())
                .isEqualTo(429);
    }
}
