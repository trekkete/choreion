package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

/** Owner, editors and athletes per project; admin access only with the owner's approval (#91, D89). */
class ProjectRolesIntegrationTests extends IntegrationTest {

    @Test
    void theCreatorOwnsTheProjectAndManagesItsMembers() throws Exception {
        String admin = adminToken();
        UUID project = createProject(admin);
        Response p = get("/api/projects/" + project, admin);
        assertThat(p.json().path("role").asString()).isEqualTo("OWNER");
        assertThat(p.json().path("access").asString()).isEqualTo("EDIT");
        assertThat(p.json().path("owner").path("email").asString()).isEqualTo(ADMIN_EMAIL);

        TestUser person = createUser("USER");
        Response added = post("/api/projects/" + project + "/members", admin,
                Map.of("email", person.email().toUpperCase(), "role", "ATHLETE"));
        assertThat(added.status()).isEqualTo(201);
        assertThat(get("/api/projects/" + project, person.token()).json().path("role").asString()).isEqualTo("ATHLETE");
        assertThat(post("/api/projects/" + project + "/lock", person.token(), null).status()).isEqualTo(403);

        assertThat(post("/api/projects/" + project + "/members", admin,
                Map.of("email", person.email(), "role", "EDITOR")).code()).isEqualTo("already_member");
        assertThat(post("/api/projects/" + project + "/members", admin,
                Map.of("email", "nobody-" + UUID.randomUUID() + "@test.local", "role", "EDITOR")).code())
                .isEqualTo("user_not_found");
        assertThat(post("/api/projects/" + project + "/members", admin,
                Map.of("email", person.email(), "role", "OWNER")).status()).isEqualTo(400);

        // Promoted to editor: can take the lock; back to athlete: loses it.
        assertThat(put("/api/projects/" + project + "/members/" + person.id() + "/role", admin,
                Map.of("role", "EDITOR")).status()).isEqualTo(204);
        lock(person.token(), project);
        assertThat(get("/api/auth/me", person.token()).json().path("editsProjects").asBoolean()).isTrue();
        put("/api/projects/" + project + "/members/" + person.id() + "/role", admin, Map.of("role", "ATHLETE"));
        assertThat(get("/api/projects/" + project + "/lock", admin).json().path("locked").asBoolean()).isFalse();

        // Editors cannot change roles, remove people or delete the project.
        TestUser editor = createUser("EDITOR");
        addMember(admin, project, editor.id());
        assertThat(put("/api/projects/" + project + "/members/" + person.id() + "/role", editor.token(),
                Map.of("role", "EDITOR")).status()).isEqualTo(403);
        assertThat(delete("/api/projects/" + project + "/members/" + person.id(), editor.token()).status())
                .isEqualTo(403);
        assertThat(delete("/api/projects/" + project, editor.token()).status()).isEqualTo(403);
        assertThat(get("/api/projects/" + project + "/access-requests", editor.token()).status()).isEqualTo(403);
    }

    @Test
    void anAdminOpensProjectsOfOthersOnlyWithTheOwnersApproval() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        TestUser other = createUser("ADMIN");

        // Listed to admins (no content), but not openable.
        Response list = get("/api/admin/projects", other.token());
        assertThat(list.status()).isEqualTo(200);
        assertThat(findById(list, project).path("myRole").isNull()).isTrue();
        assertThat(get("/api/projects/" + project, other.token()).status()).isEqualTo(404);
        assertThat(get("/api/projects/" + project + "/document", other.token()).status()).isEqualTo(404);
        assertThat(get("/api/projects", other.token()).json().toString()).doesNotContain(project.toString());

        Response request = post("/api/admin/projects/" + project + "/access-requests", other.token(),
                Map.of("reason", "Assistenza richiesta"));
        assertThat(request.status()).isEqualTo(201);
        UUID requestId = request.id();
        assertThat(post("/api/admin/projects/" + project + "/access-requests", other.token(),
                Map.of("reason", "Ancora")).code()).isEqualTo("access_already_requested");
        assertThat(get("/api/projects/" + project, owner).json().path("pendingAccessRequests").asInt()).isEqualTo(1);
        // Still closed while pending; only the owner decides.
        assertThat(get("/api/projects/" + project, other.token()).status()).isEqualTo(404);
        assertThat(post("/api/projects/" + project + "/access-requests/" + requestId + "/approve", other.token(),
                null).status()).isEqualTo(404);

        assertThat(post("/api/projects/" + project + "/access-requests/" + requestId + "/approve", owner, null)
                .status()).isEqualTo(204);
        Response opened = get("/api/projects/" + project, other.token());
        assertThat(opened.status()).isEqualTo(200);
        assertThat(opened.json().path("role").asString()).isEqualTo("ADMIN");
        assertThat(opened.json().path("access").asString()).isEqualTo("EDIT");
        assertThat(opened.json().path("adminAccessUntil").isNull()).isFalse();
        assertThat(get("/api/projects", other.token()).json().toString()).contains(project.toString());
        // An admin with access edits but does not manage the project.
        assertThat(delete("/api/projects/" + project, other.token()).status()).isEqualTo(403);

        Response overview = get("/api/projects/" + project + "/access-requests", owner);
        assertThat(overview.json().path("requests").get(0).path("active").asBoolean()).isTrue();
        assertThat(overview.json().path("log").toString()).contains("REQUESTED", "APPROVED", "OPENED");

        assertThat(delete("/api/projects/" + project + "/access-requests/" + requestId, owner).status())
                .isEqualTo(204);
        // Revoked: its own code, so that the app can say so and leave the project.
        Response gone = get("/api/projects/" + project, other.token());
        assertThat(gone.status()).isEqualTo(404);
        assertThat(gone.code()).isEqualTo("project_unavailable");
        assertThat(get("/api/projects/" + project + "/document", other.token()).code())
                .isEqualTo("project_unavailable");
        assertThat(get("/api/projects/" + project + "/access-requests", owner).json().path("log").toString())
                .contains("REVOKED");
    }

    @Test
    void theOwnerCanDenyAndTheAdminCanWithdraw() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        TestUser other = createUser("ADMIN");
        UUID first = post("/api/admin/projects/" + project + "/access-requests", other.token(),
                Map.of("reason", "Prima")).id();
        assertThat(post("/api/projects/" + project + "/access-requests/" + first + "/deny", owner, null).status())
                .isEqualTo(204);
        assertThat(post("/api/projects/" + project + "/access-requests/" + first + "/approve", owner, null).code())
                .isEqualTo("access_request_closed");
        assertThat(get("/api/projects/" + project, other.token()).status()).isEqualTo(404);

        UUID second = post("/api/admin/projects/" + project + "/access-requests", other.token(),
                Map.of("reason", "Seconda")).id();
        assertThat(delete("/api/admin/access-requests/" + second, other.token()).status()).isEqualTo(204);
        assertThat(get("/api/projects/" + project, owner).json().path("pendingAccessRequests").asInt()).isZero();

        // Plain users cannot use the admin side.
        TestUser user = createUser("USER");
        assertThat(get("/api/admin/projects", user.token()).status()).isEqualTo(403);
    }

    @Test
    void ownersCannotBeDeletedWhileTheyOwnProjects() throws Exception {
        String admin = adminToken();
        TestUser owner = createUser("ADMIN");
        grantLicense(owner.id(), "GOLD", null);
        UUID project = createProject(owner.token());
        assertThat(delete("/api/admin/users/" + owner.id(), admin).code()).isEqualTo("user_owns_projects");
        assertThat(delete("/api/projects/" + project, owner.token()).status()).isEqualTo(204);
        assertThat(delete("/api/admin/users/" + owner.id(), admin).status()).isEqualTo(204);
    }

    @Test
    void globalEditorRoleNoLongerExists() throws Exception {
        Response r = post("/api/admin/users", adminToken(), Map.of("email", unique("ed") + "@test.local",
                "fullName", "Ed", "role", "EDITOR", "password", "password-123"));
        assertThat(r.status()).isEqualTo(400);
    }

    private static tools.jackson.databind.JsonNode findById(Response list, UUID id) {
        for (tools.jackson.databind.JsonNode node : list.json()) {
            if (node.path("id").asString().equals(id.toString())) {
                return node;
            }
        }
        throw new AssertionError("not listed: " + id);
    }
}
