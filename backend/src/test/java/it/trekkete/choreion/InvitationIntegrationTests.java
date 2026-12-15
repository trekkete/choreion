package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;

/** Invitation links (#93, Q36, D91). */
class InvitationIntegrationTests extends IntegrationTest {

    private static String code(Response created) {
        String link = created.json().path("link").asString();
        assertThat(link).startsWith("http://choreion.test/invite/");
        return link.substring(link.lastIndexOf('/') + 1);
    }

    @Test
    void anAthleteLinkAddsThePersonAndLinksTheAthleteOnce() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        lock(owner, project);
        UUID athlete = createAthlete(owner, project, "Livia", "L", "WIND");
        delete("/api/projects/" + project + "/lock", owner);

        Response created = post("/api/projects/" + project + "/invitations", owner,
                Map.of("role", "ATHLETE", "athleteId", athlete));
        assertThat(created.status()).isEqualTo(201);
        String code = code(created);

        // Anyone can see what the link is about, without signing in.
        Response preview = get("/api/invitations/" + code, null);
        assertThat(preview.status()).isEqualTo(200);
        assertThat(preview.json().path("state").asString()).isEqualTo("VALID");
        assertThat(preview.json().path("athleteName").asString()).isEqualTo("Livia");
        assertThat(preview.json().path("role").asString()).isEqualTo("ATHLETE");
        assertThat(get("/api/invitations/not-a-code", null).status()).isEqualTo(404);

        TestUser person = createUser("USER");
        Response accepted = post("/api/invitations/" + code + "/accept", person.token(), null);
        assertThat(accepted.status()).isEqualTo(200);
        assertThat(accepted.json().path("projectId").asString()).isEqualTo(project.toString());
        assertThat(get("/api/projects/" + project, person.token()).json().path("role").asString()).isEqualTo("ATHLETE");
        assertThat(get("/api/projects/" + project + "/my-athlete", person.token()).json().path("athleteId").asString())
                .isEqualTo(athlete.toString());

        // Single use; and no new link for an athlete already linked.
        assertThat(get("/api/invitations/" + code, null).json().path("state").asString()).isEqualTo("USED");
        TestUser other = createUser("USER");
        assertThat(post("/api/invitations/" + code + "/accept", other.token(), null).code())
                .isEqualTo("invitation_used");
        assertThat(post("/api/projects/" + project + "/invitations", owner,
                Map.of("role", "ATHLETE", "athleteId", athlete)).code()).isEqualTo("athlete_already_mapped");
    }

    @Test
    void aNewLinkReplacesThePreviousOneAndLinksCanBeRevoked() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        lock(owner, project);
        UUID athlete = createAthlete(owner, project, "Mirko", "Mi", "WIND");
        delete("/api/projects/" + project + "/lock", owner);
        String first = code(post("/api/projects/" + project + "/invitations", owner,
                Map.of("role", "ATHLETE", "athleteId", athlete)));
        Response second = post("/api/projects/" + project + "/invitations", owner,
                Map.of("role", "ATHLETE", "athleteId", athlete));
        assertThat(get("/api/invitations/" + first, null).json().path("state").asString()).isEqualTo("REVOKED");
        assertThat(get("/api/invitations/" + code(second), null).json().path("state").asString()).isEqualTo("VALID");

        UUID id = UUID.fromString(second.json().path("invitation").path("id").asString());
        assertThat(delete("/api/projects/" + project + "/invitations/" + id, owner).status()).isEqualTo(204);
        assertThat(get("/api/invitations/" + code(second), null).json().path("state").asString()).isEqualTo("REVOKED");
        Response list = get("/api/projects/" + project + "/invitations", owner);
        assertThat(list.json().size()).isEqualTo(2);
        assertThat(list.json().get(0).path("athleteName").asString()).isEqualTo("Mi · Mirko");
    }

    @Test
    void onlyTheOwnerInvitesEditorsAndEditorsInviteAthletes() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        TestUser editor = createUser("EDITOR");
        addMember(owner, project, editor.id());
        lock(editor.token(), project);
        UUID athlete = createAthlete(editor.token(), project, "Noemi", "No", "WIND");
        delete("/api/projects/" + project + "/lock", editor.token());

        assertThat(post("/api/projects/" + project + "/invitations", editor.token(), Map.of("role", "EDITOR"))
                .status()).isEqualTo(403);
        assertThat(post("/api/projects/" + project + "/invitations", editor.token(),
                Map.of("role", "ATHLETE", "athleteId", athlete)).status()).isEqualTo(201);
        assertThat(post("/api/projects/" + project + "/invitations", editor.token(), Map.of("role", "ATHLETE"))
                .code()).isEqualTo("athlete_required");

        // An editor link promotes an athlete already in the project.
        TestUser athleteUser = createUser("USER");
        addMember(owner, project, athleteUser.id());
        String code = code(post("/api/projects/" + project + "/invitations", owner, Map.of("role", "EDITOR")));
        assertThat(get("/api/invitations/" + code, null).json().path("athleteName").isNull()).isTrue();
        post("/api/invitations/" + code + "/accept", athleteUser.token(), null);
        assertThat(get("/api/projects/" + project, athleteUser.token()).json().path("role").asString())
                .isEqualTo("EDITOR");
        // The owner cannot use a link of their own project.
        String another = code(post("/api/projects/" + project + "/invitations", owner, Map.of("role", "EDITOR")));
        assertThat(post("/api/invitations/" + another + "/accept", owner, null).code()).isEqualTo("already_owner");
        // Accepting needs an account.
        assertThat(post("/api/invitations/" + another + "/accept", null, null).status()).isEqualTo(401);
    }

    @Test
    void linksOfABlockedProjectCannotBeUsed() throws Exception {
        TestUser owner = createUser("USER");
        UUID license = grantLicense(owner.id(), "SILVER", 1);
        UUID project = createProject(owner.token());
        String code = code(post("/api/projects/" + project + "/invitations", owner.token(), Map.of("role", "EDITOR")));
        post("/api/admin/licenses/" + license + "/revoke", adminToken(), null);
        assertThat(get("/api/invitations/" + code, null).json().path("state").asString()).isEqualTo("UNAVAILABLE");
        TestUser person = createUser("USER");
        assertThat(post("/api/invitations/" + code + "/accept", person.token(), null).code())
                .isEqualTo("invitation_unavailable");
    }
}
