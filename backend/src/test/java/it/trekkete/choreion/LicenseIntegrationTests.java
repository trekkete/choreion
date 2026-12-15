package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

class LicenseIntegrationTests extends IntegrationTest {

    private static Map<String, Object> body(Object... pairs) {
        Map<String, Object> map = new HashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put((String) pairs[i], pairs[i + 1]);
        }
        return map;
    }

    @Test
    void onlyAdminsManageLicenses() throws Exception {
        TestUser editor = createUser("EDITOR");
        assertThat(get("/api/admin/licenses", editor.token()).status()).isEqualTo(403);
        assertThat(post("/api/admin/licenses", editor.token(),
                body("userId", editor.id(), "plan", "GOLD")).status()).isEqualTo(403);
    }

    @Test
    void trialLastsTheConfiguredDaysAndWorksAsSilver() throws Exception {
        String admin = adminToken();
        TestUser user = createUser("USER");
        Response created = post("/api/admin/licenses", admin, body("userId", user.id(), "plan", "TRIAL"));
        assertThat(created.status()).isEqualTo(201);
        assertThat(created.json().path("status").asString()).isEqualTo("ACTIVE");
        assertThat(created.json().path("source").asString()).isEqualTo("MANUAL");
        assertThat(created.json().path("maxProjects").asInt()).isEqualTo(1);
        assertThat(created.json().path("userEmail").asString()).isEqualTo(user.email());
        Instant start = Instant.parse(created.json().path("startsAt").asString());
        Instant end = Instant.parse(created.json().path("endsAt").asString());
        assertThat(Duration.between(start, end)).isEqualTo(Duration.ofDays(7));

        Response settings = get("/api/admin/licenses/settings", admin);
        assertThat(settings.json().path("trialDays").asInt()).isEqualTo(7);
        assertThat(settings.json().path("silverMaxProjects").asInt()).isEqualTo(1);
    }

    @Test
    void entitlementIsTheBestActiveLicenseAndRevokingEndsIt() throws Exception {
        String admin = adminToken();
        TestUser user = createUser("EDITOR");
        assertThat(get("/api/admin/licenses/entitlement/" + user.id(), admin).body()).isEmpty();

        Response silver = post("/api/admin/licenses", admin,
                body("userId", user.id(), "plan", "SILVER", "maxProjects", 3, "note", "società"));
        assertThat(silver.json().path("maxProjects").asInt()).isEqualTo(3);
        Response gold = post("/api/admin/licenses", admin, body("userId", user.id(), "plan", "GOLD"));
        assertThat(gold.json().path("maxProjects").isNull()).isTrue();

        Response entitlement = get("/api/admin/licenses/entitlement/" + user.id(), admin);
        assertThat(entitlement.json().path("plan").asString()).isEqualTo("GOLD");
        assertThat(entitlement.json().path("maxProjects").isNull()).isTrue();

        String goldId = gold.json().path("id").asString();
        Response revoked = post("/api/admin/licenses/" + goldId + "/revoke", admin, null);
        assertThat(revoked.json().path("status").asString()).isEqualTo("REVOKED");
        entitlement = get("/api/admin/licenses/entitlement/" + user.id(), admin);
        assertThat(entitlement.json().path("plan").asString()).isEqualTo("SILVER");
        assertThat(entitlement.json().path("maxProjects").asInt()).isEqualTo(3);

        // Active only: the revoked one is gone, the silver one is there.
        Response active = get("/api/admin/licenses?activeOnly=true", admin);
        assertThat(active.body()).contains(silver.json().path("id").asString()).doesNotContain(goldId);
    }

    @Test
    void validatesPeriodsAndLimitsAndUpdatesManualLicenses() throws Exception {
        String admin = adminToken();
        TestUser user = createUser("USER");
        Instant now = Instant.now();
        Response badPeriod = post("/api/admin/licenses", admin, body("userId", user.id(), "plan", "SILVER",
                "startsAt", now.toString(), "endsAt", now.minusSeconds(60).toString()));
        assertThat(badPeriod.status()).isEqualTo(400);
        assertThat(badPeriod.json().path("code").asString()).isEqualTo("invalid_license_period");
        Response goldLimit = post("/api/admin/licenses", admin,
                body("userId", user.id(), "plan", "GOLD", "maxProjects", 2));
        assertThat(goldLimit.json().path("code").asString()).isEqualTo("invalid_license_limit");
        assertThat(post("/api/admin/licenses", admin, body("userId", UUID.randomUUID(), "plan", "GOLD")).status())
                .isEqualTo(404);

        Response future = post("/api/admin/licenses", admin, body("userId", user.id(), "plan", "SILVER",
                "startsAt", now.plus(Duration.ofDays(2)).toString()));
        assertThat(future.json().path("status").asString()).isEqualTo("SCHEDULED");
        String id = future.json().path("id").asString();
        Response updated = put("/api/admin/licenses/" + id, admin, body("plan", "GOLD",
                "startsAt", now.minusSeconds(3600).toString(), "endsAt", now.minusSeconds(60).toString()));
        assertThat(updated.status()).isEqualTo(200);
        assertThat(updated.json().path("plan").asString()).isEqualTo("GOLD");
        assertThat(updated.json().path("status").asString()).isEqualTo("EXPIRED");
    }
}
