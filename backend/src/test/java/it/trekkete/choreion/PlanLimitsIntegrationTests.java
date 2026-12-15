package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;

import it.trekkete.choreion.support.IntegrationTest;

/** License limits on projects and blocked projects (#92, D87, D88, D90). */
class PlanLimitsIntegrationTests extends IntegrationTest {

    @Test
    void withoutALicenseNobodyCreatesProjects() throws Exception {
        TestUser user = createUser("USER");
        Response plan = get("/api/projects/plan", user.token());
        assertThat(plan.json().path("plan").isNull()).isTrue();
        assertThat(plan.json().path("canCreate").asBoolean()).isFalse();
        assertThat(post("/api/projects", user.token(), Map.of("name", "No")).code()).isEqualTo("license_required");
    }

    @Test
    void theTrialAllowsItsProjectsButNoFiles() throws Exception {
        TestUser user = createUser("USER");
        grantLicense(user.id(), "TRIAL", 1);
        Response plan = get("/api/projects/plan", user.token());
        assertThat(plan.json().path("plan").asString()).isEqualTo("TRIAL");
        assertThat(plan.json().path("canCreate").asBoolean()).isTrue();
        assertThat(plan.json().path("canImport").asBoolean()).isFalse();

        UUID project = createProject(user.token());
        Response p = get("/api/projects/" + project, user.token());
        assertThat(p.json().path("role").asString()).isEqualTo("OWNER");
        assertThat(p.json().path("filesAllowed").asBoolean()).isFalse();
        assertThat(post("/api/projects", user.token(), Map.of("name", "Two")).code()).isEqualTo("plan_limit_reached");
        assertThat(get("/api/projects/" + project + "/export", user.token()).code()).isEqualTo("not_in_trial");
        Response imported = upload(user.token(), "/api/projects/import");
        assertThat(imported.code()).isEqualTo("not_in_trial");
    }

    @Test
    void anExpiredLicenseBlocksTheProjectsAndHidesThemFromTheMembers() throws Exception {
        TestUser owner = createUser("USER");
        UUID license = grantLicense(owner.id(), "SILVER", 2);
        UUID project = createProject(owner.token());
        TestUser athlete = createUser("USER");
        TestUser editor = createUser("EDITOR");
        addMember(owner.token(), project, athlete.id());
        addMember(owner.token(), project, editor.id());
        lock(editor.token(), project);

        assertThat(post("/api/admin/licenses/" + license + "/revoke", adminToken(), null).status()).isEqualTo(200);

        Response p = get("/api/projects/" + project, owner.token());
        assertThat(p.json().path("blocked").asString()).isEqualTo("NO_LICENSE");
        assertThat(p.json().path("access").asString()).isEqualTo("VIEW");
        assertThat(get("/api/projects/" + project + "/document", owner.token()).status()).isEqualTo(200);
        assertThat(post("/api/projects/" + project + "/lock", owner.token(), null).code()).isEqualTo("project_blocked");
        // The editor's lock no longer lets them write.
        assertThat(post("/api/projects/" + project + "/athletes", editor.token(),
                Map.of("name", "X", "initial", "X", "category", "WIND")).status()).isEqualTo(404);
        assertThat(get("/api/projects/" + project + "/export", owner.token()).code()).isEqualTo("project_blocked");

        for (TestUser member : new TestUser[] {athlete, editor}) {
            assertThat(get("/api/projects/" + project, member.token()).status()).isEqualTo(404);
            assertThat(get("/api/projects", member.token()).json().toString()).doesNotContain(project.toString());
        }

        // A new license unblocks everything.
        grantLicense(owner.id(), "GOLD", null);
        assertThat(get("/api/projects/" + project, athlete.token()).status()).isEqualTo(200);
        assertThat(get("/api/projects/" + project, owner.token()).json().path("blocked").isNull()).isTrue();
    }

    @Test
    void withFewerProjectsAllowedTheOwnerChoosesWhichStayActive() throws Exception {
        TestUser owner = createUser("USER");
        UUID gold = grantLicense(owner.id(), "GOLD", null);
        UUID first = createProject(owner.token());
        UUID second = createProject(owner.token());
        post("/api/admin/licenses/" + gold + "/revoke", adminToken(), null);
        grantLicense(owner.id(), "SILVER", 1);

        // Over the limit: everything is blocked until the owner chooses.
        Response plan = get("/api/projects/plan", owner.token());
        assertThat(plan.json().path("overLimit").asBoolean()).isTrue();
        assertThat(plan.json().path("activeProjects").asInt()).isEqualTo(2);
        assertThat(get("/api/projects/" + first, owner.token()).json().path("blocked").asString())
                .isEqualTo("OVER_LIMIT");

        Response parked = put("/api/projects/" + second + "/parked", owner.token(), Map.of("parked", true));
        assertThat(parked.json().path("blocked").asString()).isEqualTo("PARKED");
        assertThat(get("/api/projects/" + first, owner.token()).json().path("blocked").isNull()).isTrue();
        lock(owner.token(), first);
        delete("/api/projects/" + first + "/lock", owner.token());

        // No room to bring it back, nor to create another one.
        assertThat(put("/api/projects/" + second + "/parked", owner.token(), Map.of("parked", false)).code())
                .isEqualTo("plan_limit_reached");
        assertThat(post("/api/projects", owner.token(), Map.of("name", "Three")).code())
                .isEqualTo("plan_limit_reached");
        // Swap: park the first, bring back the second.
        put("/api/projects/" + first + "/parked", owner.token(), Map.of("parked", true));
        assertThat(put("/api/projects/" + second + "/parked", owner.token(), Map.of("parked", false)).json()
                .path("blocked").isNull()).isTrue();
        // Only the owner parks.
        TestUser editor = createUser("EDITOR");
        addMember(owner.token(), second, editor.id());
        assertThat(put("/api/projects/" + second + "/parked", editor.token(), Map.of("parked", true)).status())
                .isEqualTo(403);
    }

    private Response upload(String token, String url) throws Exception {
        var result = mvc.perform(multipart(url)
                .file(new MockMultipartFile("file", "project.choreion", "application/zip", new byte[] {1, 2, 3}))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)).andReturn();
        return new Response(result.getResponse().getStatus(), result.getResponse().getContentAsString(), json);
    }
}
