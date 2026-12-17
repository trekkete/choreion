package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

class PermissionIntegrationTests extends IntegrationTest {

    @Test
    void onlyAdminsCreateProjects() throws Exception {
        TestUser editor = createUser("EDITOR");
        assertThat(post("/api/projects", editor.token(), Map.of("name", "nope")).status()).isEqualTo(403);
    }

    @Test
    void usersSeeOnlyAssignedProjects() throws Exception {
        String admin = adminToken();
        UUID assigned = createProject(admin);
        UUID other = createProject(admin);
        TestUser user = createUser("USER");
        addMember(admin, assigned, user.id());

        Response list = get("/api/projects", user.token());
        assertThat(list.status()).isEqualTo(200);
        assertThat(list.json().size()).isEqualTo(1);
        assertThat(list.json().get(0).path("id").asString()).isEqualTo(assigned.toString());
        assertThat(list.json().get(0).path("access").asString()).isEqualTo("VIEW");

        assertThat(get("/api/projects/" + assigned + "/document", user.token()).status()).isEqualTo(200);
        assertThat(get("/api/projects/" + other, user.token()).status()).isEqualTo(404);
        assertThat(get("/api/projects/" + other + "/document", user.token()).status()).isEqualTo(404);
    }

    @Test
    void baseUsersAreReadOnly() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        TestUser user = createUser("USER");
        addMember(admin, project, user.id());

        assertThat(post("/api/projects/" + project + "/lock", user.token(), null).status()).isEqualTo(403);
        assertThat(post("/api/projects/" + project + "/athletes", user.token(),
                Map.of("name", "A", "initial", "A", "category", "WIND")).status()).isEqualTo(403);
        assertThat(get("/api/projects/" + project + "/members", user.token()).status()).isEqualTo(403);
        assertThat(get("/api/projects/" + project + "/export", user.token()).status()).isEqualTo(403);
    }

    @Test
    void editorsEditOnlyAssignedProjectsAndOnlyWithTheLock() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        UUID notAssigned = createProject(admin);
        TestUser editor = createUser("EDITOR");
        addMember(admin, project, editor.id());

        assertThat(post("/api/projects/" + notAssigned + "/lock", editor.token(), null).status()).isEqualTo(404);

        Response noLock = post("/api/projects/" + project + "/athletes", editor.token(),
                Map.of("name", "A", "initial", "A", "category", "WIND"));
        assertThat(noLock.status()).isEqualTo(423);
        assertThat(noLock.code()).isEqualTo("lock_required");

        lock(editor.token(), project);
        assertThat(createAthlete(editor.token(), project, "Anna", "A", "WIND")).isNotNull();
    }

    @Test
    void onlyOneEditorAtATime() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        TestUser first = createUser("EDITOR");
        TestUser second = createUser("EDITOR");
        addMember(admin, project, first.id());
        addMember(admin, project, second.id());

        lock(first.token(), project);
        Response denied = post("/api/projects/" + project + "/lock", second.token(), null);
        assertThat(denied.status()).isEqualTo(423);
        assertThat(denied.code()).isEqualTo("locked_by_other");
        assertThat(denied.json().path("holderId").asString()).isEqualTo(first.id().toString());

        Response status = get("/api/projects/" + project + "/lock", second.token());
        assertThat(status.json().path("locked").asBoolean()).isTrue();
        assertThat(status.json().path("mine").asBoolean()).isFalse();

        // Leaving editor mode releases the lock.
        assertThat(delete("/api/projects/" + project + "/lock", first.token()).status()).isEqualTo(204);
        lock(second.token(), project);

        // Logging out releases every lock of the user.
        assertThat(post("/api/auth/logout", second.token(), null).status()).isEqualTo(204);
        lock(first.token(), project);
    }

    @Test
    void adminCanForceReleaseALock() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        TestUser editor = createUser("EDITOR");
        TestUser other = createUser("EDITOR");
        addMember(admin, project, editor.id());
        addMember(admin, project, other.id());
        lock(editor.token(), project);

        delete("/api/projects/" + project + "/lock?force=true", other.token());
        assertThat(get("/api/projects/" + project + "/lock", admin).json().path("locked").asBoolean()).isTrue();

        assertThat(delete("/api/projects/" + project + "/lock?force=true", admin).status()).isEqualTo(204);
        assertThat(get("/api/projects/" + project + "/lock", admin).json().path("locked").asBoolean()).isFalse();
    }

    @Test
    void editorsMapOnlyMembersToAthletes() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        TestUser editor = createUser("EDITOR");
        TestUser athleteUser = createUser("USER");
        TestUser outsider = createUser("USER");
        addMember(admin, project, editor.id());
        addMember(admin, project, athleteUser.id());
        lock(editor.token(), project);
        UUID athlete = createAthlete(editor.token(), project, "Marco", "M", "PERCUSSION");

        // Editors cannot add people to the project: only the owner.
        assertThat(post("/api/projects/" + project + "/members", editor.token(),
                Map.of("email", outsider.email(), "role", "ATHLETE")).status()).isEqualTo(403);

        Response notMember = put("/api/projects/" + project + "/members/" + outsider.id() + "/athlete",
                editor.token(), Map.of("athleteId", athlete));
        assertThat(notMember.status()).isEqualTo(400);

        assertThat(put("/api/projects/" + project + "/members/" + athleteUser.id() + "/athlete", editor.token(),
                Map.of("athleteId", athlete)).status()).isEqualTo(204);
        Response mine = get("/api/projects/" + project + "/my-athlete", athleteUser.token());
        assertThat(mine.json().path("athleteId").asString()).isEqualTo(athlete.toString());

        Response taken = put("/api/projects/" + project + "/members/" + editor.id() + "/athlete", editor.token(),
                Map.of("athleteId", athlete));
        assertThat(taken.status()).isEqualTo(409);

        // Owner first, then the two members.
        Response members = get("/api/projects/" + project + "/members", editor.token());
        assertThat(members.json().size()).isEqualTo(3);
        assertThat(members.json().get(0).path("role").asString()).isEqualTo("OWNER");

        // Removing the member also removes the mapping.
        assertThat(delete("/api/projects/" + project + "/members/" + athleteUser.id(), admin).status())
                .isEqualTo(204);
        assertThat(get("/api/projects/" + project + "/my-athlete", athleteUser.token()).status()).isEqualTo(404);
    }

    @Test
    void settingsHaveRegulationDefaultsAndCanBeChanged() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        Response p = get("/api/projects/" + project, admin);
        assertThat(p.json().path("settings").path("fieldWidth").asDouble()).isEqualTo(28.0);
        assertThat(p.json().path("settings").path("fieldDepth").asDouble()).isEqualTo(22.0);
        assertThat(p.json().path("settings").path("snapStep").asDouble()).isEqualTo(0.5);
        assertThat(p.json().path("settings").path("categoryColors").path("PERCUSSION").asString())
                .isEqualTo("#1FB36A");

        lock(admin, project);
        Response updated = put("/api/projects/" + project + "/settings", admin, Map.of("settings", Map.of(
                "fieldWidth", 30, "fieldDepth", 20, "snapStep", 0.25, "gridVisible", false, "gridSize", 2.5,
                "categoryColors", Map.of("WIND", "#123abc"))));
        assertThat(updated.status()).isEqualTo(200);
        assertThat(updated.json().path("settings").path("categoryColors").path("WIND").asString())
                .isEqualTo("#123ABC");
        assertThat(updated.json().path("settings").path("categoryColors").path("FLAG_BEARER").asString())
                .isEqualTo("#F2C744");
        delete("/api/projects/" + project + "/lock", admin);
    }

    @Test
    void customFormationsAreSavedInTheSettings() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        lock(admin, project);
        Map<String, Object> formation = Map.of("id", "f1", "name", "Stella",
                "points", java.util.List.of(Map.of("x", -1, "y", 0), Map.of("x", 1, "y", 0), Map.of("x", 0, "y", 1.5)));
        Response saved = put("/api/projects/" + project + "/settings", admin, Map.of("settings", Map.of(
                "fieldWidth", 28, "fieldDepth", 22, "snapStep", 0.5, "gridVisible", true, "gridSize", 2.5,
                "categoryColors", Map.of(), "customFormations", java.util.List.of(formation))));
        assertThat(saved.status()).isEqualTo(200);
        assertThat(saved.json().path("settings").path("customFormations").get(0).path("name").asString())
                .isEqualTo("Stella");
        assertThat(get("/api/projects/" + project + "/document", admin).json().path("project").path("settings")
                .path("customFormations").get(0).path("points").size()).isEqualTo(3);
        // A formation without places is refused.
        Response empty = put("/api/projects/" + project + "/settings", admin, Map.of("settings", Map.of(
                "fieldWidth", 28, "fieldDepth", 22, "snapStep", 0.5, "gridVisible", true, "gridSize", 2.5,
                "categoryColors", Map.of(), "customFormations",
                java.util.List.of(Map.of("id", "f2", "name", "Vuota", "points", java.util.List.of())))));
        assertThat(empty.status()).isEqualTo(400);
        delete("/api/projects/" + project + "/lock", admin);
    }
}
