package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

import it.trekkete.choreion.support.IntegrationTest;

/** Draft pieces and choreographies, seen only by who can edit (#108, D95). */
class DraftIntegrationTests extends IntegrationTest {

    private JsonNode piece(Response document, UUID id) {
        for (JsonNode p : document.json().path("pieces")) {
            if (p.path("id").asString().equals(id.toString())) {
                return p;
            }
        }
        throw new AssertionError("piece not found: " + id);
    }

    @Test
    void athletesSkipPiecesInProgressButStartTheNextOneFromTheRealPositions() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        TestUser athlete = createUser("USER");
        addMember(owner, project, athlete.id());
        lock(owner, project);
        UUID wind = createAthlete(owner, project, "Livia", "L", "WIND");
        String base = "/api/projects/" + project;

        UUID first = createPiece(owner, project, "WINDS", false);
        UUID c1 = createChoreography(owner, project, first, 1, 4);
        assertThat(put(base + "/choreographies/" + c1 + "/movements/" + wind, owner,
                Map.of("positions", straightPath(5, 0, 5, 1))).status()).isEqualTo(200);

        // Second piece: a published choreography and a draft one, which moves Livia further.
        UUID second = createPiece(owner, project, "WINDS", false);
        UUID published = createChoreography(owner, project, second, 1, 4);
        put(base + "/choreographies/" + published + "/movements/" + wind, owner,
                Map.of("positions", straightPath(5, 4, 5, 0.5)));
        Response draftCreated = post(base + "/pieces/" + second + "/choreographies", owner,
                Map.of("name", "Prova", "startStep", 9, "lengthSteps", 4, "draft", true));
        assertThat(draftCreated.json().path("draft").asBoolean()).isTrue();
        UUID draft = draftCreated.id();
        put(base + "/choreographies/" + draft + "/movements/" + wind, owner,
                Map.of("positions", straightPath(5, 6, 5, 1)));

        UUID third = createPiece(owner, project, "WINDS", false);

        // The editor sees everything.
        Response full = get(base + "/document", owner);
        assertThat(piece(full, second).path("inProgress").asBoolean()).isFalse();
        assertThat(piece(full, second).path("choreographies").size()).isEqualTo(2);

        // The athlete: the second piece is in progress, empty, with where everyone ends.
        Response seen = get(base + "/document", athlete.token());
        JsonNode inProgress = piece(seen, second);
        assertThat(inProgress.path("inProgress").asBoolean()).isTrue();
        assertThat(inProgress.path("choreographies").size()).isZero();
        JsonNode carry = inProgress.path("carry").get(0);
        assertThat(carry.path("athleteId").asString()).isEqualTo(wind.toString());
        assertThat(carry.path("position").path("x").asDouble()).isEqualTo(10.0);
        assertThat(piece(seen, first).path("choreographies").size()).isEqualTo(1);
        assertThat(piece(seen, third).path("inProgress").asBoolean()).isFalse();
        assertThat(get(base + "/choreographies/" + published + "/movements", athlete.token()).status())
                .isEqualTo(404);
        assertThat(get(base + "/pieces/" + second + "/choreographies", athlete.token()).json().size()).isZero();

        // Published: the athlete sees it, with the moment of publication.
        assertThat(put(base + "/choreographies/" + draft + "/draft", owner, Map.of("draft", false)).status())
                .isEqualTo(200);
        JsonNode now = piece(get(base + "/document", athlete.token()), second);
        assertThat(now.path("inProgress").asBoolean()).isFalse();
        assertThat(now.path("choreographies").get(1).path("publishedAt").isNull()).isFalse();
        // Only with the lock.
        delete(base + "/lock", owner);
        assertThat(put(base + "/pieces/" + second + "/draft", owner, Map.of("draft", true)).status()).isEqualTo(423);
    }

    @Test
    void aWholePieceCanBeADraftAndDraftsStayOutOfNamedVersions() throws Exception {
        String owner = adminToken();
        UUID project = createProject(owner);
        TestUser athlete = createUser("USER");
        addMember(owner, project, athlete.id());
        lock(owner, project);
        String base = "/api/projects/" + project;
        UUID piece = createPiece(owner, project, "BOTH", false);
        createChoreography(owner, project, piece, 1, 4);
        assertThat(put(base + "/pieces/" + piece + "/draft", owner, Map.of("draft", true)).json().path("draft")
                .asBoolean()).isTrue();
        assertThat(piece(get(base + "/document", athlete.token()), piece).path("inProgress").asBoolean()).isTrue();

        UUID snapshot = post(base + "/snapshots", owner, Map.of("name", "Senza bozze")).id();
        Response restored = post(base + "/snapshots/" + snapshot + "/restore", owner, null);
        assertThat(restored.status()).isEqualTo(200);
        assertThat(get(base + "/document", owner).json().path("pieces").size()).isZero();
        delete(base + "/lock", owner);
    }
}
