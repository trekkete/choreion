package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

class AuthIntegrationTests extends IntegrationTest {

    @Test
    void systemInfoIsPublic() throws Exception {
        Response r = get("/api/system/info", null);
        assertThat(r.status()).isEqualTo(200);
        assertThat(r.json().path("name").asString()).isEqualTo("choreion");
        // Configured with a trailing slash, exposed without.
        assertThat(r.json().path("guideUrl").asString()).isEqualTo("https://docs.choreion.test");
    }

    @Test
    void theIntroductionIsShownUntilSeen() throws Exception {
        TestUser user = createUser("USER");
        assertThat(get("/api/auth/me", user.token()).json().path("onboardingSeen").asBoolean()).isFalse();
        assertThat(post("/api/auth/onboarding-seen", user.token(), null).status()).isEqualTo(204);
        assertThat(post("/api/auth/onboarding-seen", user.token(), null).status()).isEqualTo(204);
        assertThat(get("/api/auth/me", user.token()).json().path("onboardingSeen").asBoolean()).isTrue();
        Response login = post("/api/auth/login", null, java.util.Map.of("email", user.email(), "password", "password-123"));
        assertThat(login.json().path("user").path("onboardingSeen").asBoolean()).isTrue();
        assertThat(post("/api/auth/onboarding-seen", null, null).status()).isEqualTo(401);
    }

    @Test
    void bootstrapAdminCanLogIn() throws Exception {
        Response me = get("/api/auth/me", adminToken());
        assertThat(me.status()).isEqualTo(200);
        assertThat(me.json().path("role").asString()).isEqualTo("ADMIN");
        assertThat(me.json().path("fullName").asString()).isEqualTo("Test Admin");
    }

    @Test
    void emailIsCaseInsensitive() throws Exception {
        assertThat(login("ADMIN@Test.Local", ADMIN_PASSWORD)).isNotBlank();
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        Response r = post("/api/auth/login", null, Map.of("email", ADMIN_EMAIL, "password", "nope-nope"));
        assertThat(r.status()).isEqualTo(401);
        assertThat(r.code()).isEqualTo("invalid_credentials");
    }

    @Test
    void apiRequiresAuthentication() throws Exception {
        assertThat(get("/api/projects", null).status()).isEqualTo(401);
        assertThat(get("/api/projects", "not-a-token").status()).isEqualTo(401);
    }

    @Test
    void disabledUserLosesAccessImmediately() throws Exception {
        TestUser user = createUser("USER");
        assertThat(get("/api/auth/me", user.token()).status()).isEqualTo(200);
        Response update = put("/api/admin/users/" + user.id(), adminToken(),
                Map.of("email", user.email(), "fullName", "Disabled", "role", "USER", "enabled", false));
        assertThat(update.status()).isEqualTo(200);
        assertThat(get("/api/auth/me", user.token()).status()).isEqualTo(401);
        Response relogin = post("/api/auth/login", null, Map.of("email", user.email(), "password", "password-123"));
        assertThat(relogin.status()).isEqualTo(401);
    }

    @Test
    void userCanChangeOwnPassword() throws Exception {
        TestUser user = createUser("EDITOR");
        Response wrong = post("/api/auth/change-password", user.token(),
                Map.of("currentPassword", "wrong-password", "newPassword", "new-password-1"));
        assertThat(wrong.status()).isEqualTo(400);
        Response ok = post("/api/auth/change-password", user.token(),
                Map.of("currentPassword", "password-123", "newPassword", "new-password-1"));
        assertThat(ok.status()).isEqualTo(204);
        assertThat(login(user.email(), "new-password-1")).isNotBlank();
    }

    @Test
    void nonAdminsCannotManageUsers() throws Exception {
        TestUser editor = createUser("EDITOR");
        assertThat(get("/api/admin/users", editor.token()).status()).isEqualTo(403);
        assertThat(post("/api/admin/users", editor.token(), Map.of("email", "x@test.local", "fullName", "X",
                "role", "ADMIN", "password", "password-123")).status()).isEqualTo(403);
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        TestUser user = createUser("USER");
        Response r = post("/api/admin/users", adminToken(), Map.of("email", user.email().toUpperCase(),
                "fullName", "Dup", "role", "USER", "password", "password-123"));
        assertThat(r.status()).isEqualTo(409);
        assertThat(r.code()).isEqualTo("email_taken");
    }

    @Test
    void lastAdminCannotBeDemoted() throws Exception {
        Response me = get("/api/auth/me", adminToken());
        Response r = put("/api/admin/users/" + me.id(), adminToken(),
                Map.of("email", ADMIN_EMAIL, "fullName", "Test Admin", "role", "USER", "enabled", true));
        assertThat(r.status()).isEqualTo(400);
    }

    @Test
    void passwordResetRequestNeverRevealsAccounts() throws Exception {
        assertThat(post("/api/auth/password-reset/request", null, Map.of("email", "nobody@test.local")).status())
                .isEqualTo(202);
        assertThat(post("/api/auth/password-reset/request", null, Map.of("email", ADMIN_EMAIL)).status())
                .isEqualTo(202);
        Response confirm = post("/api/auth/password-reset/confirm", null,
                Map.of("token", "bogus", "newPassword", "whatever-123"));
        assertThat(confirm.status()).isEqualTo(400);
        assertThat(confirm.code()).isEqualTo("invalid_token");
    }

    @Test
    void smtpSettingsNeverExposeThePassword() throws Exception {
        Map<String, Object> settings = new java.util.HashMap<>(Map.of("host", "smtp.test.local", "port", 587,
                "username", "mailer", "password", "s3cret", "security", "STARTTLS",
                "fromAddress", "noreply@test.local"));
        Response saved = put("/api/admin/smtp", adminToken(), settings);
        assertThat(saved.status()).isEqualTo(200);
        assertThat(saved.json().path("hasPassword").asBoolean()).isTrue();
        assertThat(saved.body()).doesNotContain("s3cret");
        settings.remove("password");
        Response kept = put("/api/admin/smtp", adminToken(), settings);
        assertThat(kept.json().path("hasPassword").asBoolean()).isTrue();
    }

    @Test
    void aMailServerThatDoesNotAnswerIsReportedWithHostAndPort() throws Exception {
        // Nothing listens on port 1: like a port blocked by the hosting (#71).
        assertThat(put("/api/admin/smtp", adminToken(), Map.of("host", "127.0.0.1", "port", 1,
                "security", "SSL", "fromAddress", "noreply@test.local")).status()).isEqualTo(200);
        Response test = post("/api/admin/smtp/test", adminToken(), Map.of("to", "someone@test.local"));
        assertThat(test.status()).isEqualTo(400);
        assertThat(test.code()).isEqualTo("mail_unreachable");
        assertThat(test.json().path("host").asString()).isEqualTo("127.0.0.1");
        assertThat(test.json().path("port").asInt()).isEqualTo(1);
    }
}
