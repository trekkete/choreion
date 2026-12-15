package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import it.trekkete.choreion.mail.MailService;
import it.trekkete.choreion.support.IntegrationTest;
import it.trekkete.choreion.user.Terms;

/** Public registration, email confirmation, own trial and account deletion (#94, D92). */
class RegistrationIntegrationTests extends IntegrationTest {

    @MockitoBean
    MailService mail;

    @BeforeEach
    void openRegistration() throws Exception {
        when(mail.isConfigured()).thenReturn(true);
        assertThat(put("/api/admin/settings", adminToken(), Map.of("registrationEnabled", true)).status())
                .isEqualTo(200);
        clearInvocations(mail);
    }

    @AfterEach
    void closeRegistration() throws Exception {
        put("/api/admin/settings", adminToken(), Map.of());
    }

    private Map<String, Object> form(String email) {
        Map<String, Object> body = new HashMap<>(Map.of("email", email, "fullName", "Rita Registrata",
                "password", "password-123", "acceptTerms", true, "ageConfirmed", true,
                "termsVersion", Terms.VERSION));
        return body;
    }

    /** The link of the last email sent to the address. */
    private String lastLink(String email) {
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(mail, org.mockito.Mockito.atLeastOnce()).send(eq(email), anyString(), body.capture());
        Matcher m = Pattern.compile("(http\\S+)").matcher(body.getValue());
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    @Test
    void aNewAccountWorksOnlyAfterConfirmingTheEmail() throws Exception {
        String email = unique("rita") + "@test.local";
        assertThat(get("/api/system/info", null).json().path("registrationEnabled").asBoolean()).isTrue();
        Map<String, Object> body = form(email);
        body.put("next", "/invite/abc_DEF-1");
        assertThat(post("/api/auth/register", null, body).status()).isEqualTo(202);

        Response blocked = post("/api/auth/login", null, Map.of("email", email, "password", "password-123"));
        assertThat(blocked.code()).isEqualTo("email_not_verified");

        String link = lastLink(email);
        assertThat(link).startsWith("http://choreion.test/verify-email?token=").endsWith("&next=/invite/abc_DEF-1");
        String token = link.substring(link.indexOf("token=") + 6, link.indexOf('&'));
        assertThat(post("/api/auth/verify-email", null, Map.of("token", token)).status()).isEqualTo(204);
        assertThat(post("/api/auth/verify-email", null, Map.of("token", token)).code()).isEqualTo("invalid_token");

        Response login = post("/api/auth/login", null, Map.of("email", email, "password", "password-123"));
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.json().path("user").path("role").asString()).isEqualTo("USER");
        assertThat(login.json().path("user").path("emailVerified").asBoolean()).isTrue();
    }

    @Test
    void theAnswerDoesNotRevealRegisteredAddresses() throws Exception {
        Response r = post("/api/auth/register", null, form(ADMIN_EMAIL));
        assertThat(r.status()).isEqualTo(202);
        ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
        verify(mail).send(eq(ADMIN_EMAIL), subject.capture(), anyString());
        assertThat(subject.getValue()).contains("hai già un account");
        // The admin account is untouched.
        assertThat(post("/api/auth/login", null, Map.of("email", ADMIN_EMAIL, "password", ADMIN_PASSWORD)).status())
                .isEqualTo(200);
    }

    @Test
    void termsAgeAndAnOpenRegistrationAreRequired() throws Exception {
        String email = unique("no") + "@test.local";
        Map<String, Object> noTerms = form(email);
        noTerms.put("acceptTerms", false);
        assertThat(post("/api/auth/register", null, noTerms).code()).isEqualTo("terms_required");
        Map<String, Object> noAge = form(email);
        noAge.put("ageConfirmed", false);
        assertThat(post("/api/auth/register", null, noAge).code()).isEqualTo("terms_required");
        Map<String, Object> old = form(email);
        old.put("termsVersion", "vecchia");
        assertThat(post("/api/auth/register", null, old).code()).isEqualTo("terms_outdated");

        put("/api/admin/settings", adminToken(), Map.of());
        assertThat(post("/api/auth/register", null, form(email)).code()).isEqualTo("registration_closed");
        verify(mail, never()).send(eq(email), anyString(), anyString());
    }

    @Test
    void aUserStartsTheTrialOnceAndCanDeleteTheirAccount() throws Exception {
        TestUser user = createUser("USER");
        Response plan = get("/api/projects/plan", user.token());
        assertThat(plan.json().path("trialAvailable").asBoolean()).isTrue();
        Response started = post("/api/projects/plan/trial", user.token(), null);
        assertThat(started.status()).isEqualTo(200);
        assertThat(started.json().path("plan").asString()).isEqualTo("TRIAL");
        assertThat(started.json().path("canCreate").asBoolean()).isTrue();
        assertThat(started.json().path("trialAvailable").asBoolean()).isFalse();
        assertThat(post("/api/projects/plan/trial", user.token(), null).code()).isEqualTo("trial_not_available");
        // The admin sees it as started by the user, and can manage it.
        Response listed = get("/api/admin/licenses", adminToken());
        String trialId = null;
        for (var l : listed.json()) {
            if (l.path("userId").asString().equals(user.id().toString())) {
                assertThat(l.path("source").asString()).isEqualTo("SELF");
                trialId = l.path("id").asString();
            }
        }
        assertThat(trialId).isNotNull();
        assertThat(post("/api/admin/licenses/" + trialId + "/revoke", adminToken(), null).status()).isEqualTo(200);
        assertThat(get("/api/projects/plan", user.token()).json().path("plan").isNull()).isTrue();
        grantLicense(user.id(), "SILVER", 1);

        UUID project = createProject(user.token());
        assertThat(post("/api/auth/delete-account", user.token(), Map.of("password", "wrong-password")).code())
                .isEqualTo("wrong_password");
        assertThat(post("/api/auth/delete-account", user.token(), Map.of("password", "password-123")).code())
                .isEqualTo("user_owns_projects");
        delete("/api/projects/" + project, user.token());
        assertThat(post("/api/auth/delete-account", user.token(), Map.of("password", "password-123")).status())
                .isEqualTo(204);
        assertThat(post("/api/auth/login", null, Map.of("email", user.email(), "password", "password-123")).status())
                .isEqualTo(401);
    }

    @Test
    void aPasswordResetAlsoConfirmsTheAddress() throws Exception {
        String email = unique("reset") + "@test.local";
        post("/api/auth/register", null, form(email));
        clearInvocations(mail);
        post("/api/auth/password-reset/request", null, Map.of("email", email));
        String link = lastLink(email);
        String token = link.substring(link.indexOf("token=") + 6);
        assertThat(post("/api/auth/password-reset/confirm", null, Map.of("token", token, "newPassword", "nuova-pass-1"))
                .status()).isEqualTo(204);
        assertThat(post("/api/auth/login", null, Map.of("email", email, "password", "nuova-pass-1")).status())
                .isEqualTo(200);
    }
}
