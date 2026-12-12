package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import it.trekkete.choreion.support.IntegrationTest;
import tools.jackson.databind.JsonNode;

class ContentIntegrationTests extends IntegrationTest {

    private String editor;
    private UUID project;

    @BeforeEach
    void setUp() throws Exception {
        String admin = adminToken();
        project = createProject(admin);
        TestUser user = createUser("EDITOR");
        addMember(admin, project, user.id());
        editor = user.token();
        lock(editor, project);
    }

    private String base() {
        return "/api/projects/" + project;
    }

    @Test
    void initialsAreUniquePerCategory() throws Exception {
        createAthlete(editor, project, "Anna", "An", "WIND");
        createAthlete(editor, project, "Andrea", "An", "PERCUSSION");
        Response dup = post(base() + "/athletes", editor, Map.of("name", "Antonio", "initial", "An", "category", "WIND"));
        assertThat(dup.status()).isEqualTo(409);
        assertThat(dup.code()).isEqualTo("initial_taken");
        Response tooLong = post(base() + "/athletes", editor, Map.of("name", "X", "initial", "ABC", "category", "WIND"));
        assertThat(tooLong.status()).isEqualTo(400);
    }

    @Test
    void durationAndMeritClassAreDerivedFromSlowStepsAndBpm() throws Exception {
        // 20 slow steps at 112 BPM = 20 × 120 / 112 = 21.43 s -> class B.
        Response r = post(base() + "/pieces", editor, Map.of("name", "Gladiatore", "section", "BOTH", "bpm", 112,
                "lengthSteps", 20, "flagBearersInvolved", false));
        assertThat(r.status()).isEqualTo(201);
        assertThat(r.json().path("lengthSteps").asInt()).isEqualTo(20);
        assertThat(r.json().path("durationSeconds").asDouble()).isEqualTo(21.43);
        assertThat(r.json().path("meritClass").asString()).isEqualTo("B");
        UUID piece = r.id();
        // 21 slow steps = 22.50 s -> class A.
        Response a = put(base() + "/pieces/" + piece, editor, Map.of("name", "Gladiatore", "section", "BOTH",
                "bpm", 112, "lengthSteps", 21, "flagBearersInvolved", false));
        assertThat(a.json().path("durationSeconds").asDouble()).isEqualTo(22.5);
        assertThat(a.json().path("meritClass").asString()).isEqualTo("A");
        Response overridden = put(base() + "/pieces/" + piece, editor, Map.of("name", "Gladiatore", "section",
                "BOTH", "bpm", 112, "lengthSteps", 21, "meritClassOverride", "C", "flagBearersInvolved", false));
        assertThat(overridden.json().path("meritClass").asString()).isEqualTo("C");
        assertThat(overridden.json().path("computedMeritClass").asString()).isEqualTo("A");
        assertThat(post(base() + "/pieces", editor, Map.of("name", "x", "section", "BOTH", "bpm", 112,
                "lengthSteps", 0, "flagBearersInvolved", false)).status()).isEqualTo(400);
    }

    @Test
    void tempoChangesAreStoredAndChangeTheDuration() throws Exception {
        Response r = post(base() + "/pieces", editor, Map.of("name", "Sepol", "section", "PERCUSSION", "bpm", 175,
                "lengthSteps", 21, "tempoChanges", List.of(Map.of("beat", 31, "bpm", 80)), "flagBearersInvolved", false));
        assertThat(r.status()).isEqualTo(201);
        assertThat(r.json().path("tempoChanges").get(0).path("bpm").asInt()).isEqualTo(80);
        // 31 beats at 175 + 11 beats at 80 = 18.88 s -> class B (14.40 s and class C without the change).
        assertThat(r.json().path("durationSeconds").asDouble()).isEqualTo(18.88);
        assertThat(r.json().path("meritClass").asString()).isEqualTo("B");

        Response invalid = post(base() + "/pieces", editor, Map.of("name", "x", "section", "BOTH", "bpm", 120,
                "lengthSteps", 10, "tempoChanges", List.of(Map.of("beat", 9, "bpm", 90), Map.of("beat", 3, "bpm", 100)),
                "flagBearersInvolved", false));
        assertThat(invalid.status()).isEqualTo(400);
        assertThat(invalid.code()).isEqualTo("invalid_tempo_changes");

        JsonNode piece = get(base() + "/document", editor).json().path("pieces").get(0);
        assertThat(piece.path("tempoChanges").get(0).path("beat").asDouble()).isEqualTo(31.0);
    }

    @Test
    void piecesCanBeReordered() throws Exception {
        UUID first = createPiece(editor, project, "BOTH", false);
        UUID second = createPiece(editor, project, "BOTH", false);
        Response r = put(base() + "/pieces/order", editor, Map.of("ids", List.of(second, first)));
        assertThat(r.status()).isEqualTo(200);
        JsonNode list = get(base() + "/pieces", editor).json();
        assertThat(list.get(0).path("id").asString()).isEqualTo(second.toString());
        assertThat(put(base() + "/pieces/order", editor, Map.of("ids", List.of(first))).status()).isEqualTo(400);
    }

    @Test
    void defaultPacesDependOnThePieceSection() throws Exception {
        UUID both = createPiece(editor, project, "BOTH", false);
        UUID drumsOnly = createPiece(editor, project, "PERCUSSION", false);
        Response c1 = post(base() + "/pieces/" + both + "/choreographies", editor,
                Map.of("name", "uno", "startStep", 1, "lengthSteps", 10));
        assertThat(c1.json().path("windPace").asString()).isEqualTo("SLOW");
        assertThat(c1.json().path("percussionPace").asString()).isEqualTo("FAST");
        Response c2 = post(base() + "/pieces/" + drumsOnly + "/choreographies", editor,
                Map.of("name", "uno", "startStep", 1, "lengthSteps", 10));
        assertThat(c2.json().path("windPace").asString()).isEqualTo("FAST");
    }

    @Test
    void choreographiesAreNumberedByStartStep() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        // (10 - 4 - 20): a 10-step choreography from step 1, 4 still steps, a 20-step one from step 15.
        UUID second = createChoreography(editor, project, piece, 15, 20);
        UUID first = createChoreography(editor, project, piece, 1, 10);
        JsonNode list = get(base() + "/pieces/" + piece + "/choreographies", editor).json();
        assertThat(list.get(0).path("id").asString()).isEqualTo(first.toString());
        assertThat(list.get(0).path("number").asInt()).isEqualTo(1);
        assertThat(list.get(1).path("id").asString()).isEqualTo(second.toString());
        assertThat(list.get(1).path("number").asInt()).isEqualTo(2);
    }

    @Test
    void movementLengthDependsOnPace() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        UUID wind = createAthlete(editor, project, "Chiara", "C", "WIND");
        UUID drum = createAthlete(editor, project, "Tommaso", "T", "PERCUSSION");
        UUID choreo = createChoreography(editor, project, piece, 1, 10);
        String url = base() + "/choreographies/" + choreo + "/movements/";

        // Winds at slow pace: 10 steps -> 11 positions. Drums at fast pace: 19 steps -> 20 positions.
        Response wrong = put(url + wind, editor, Map.of("positions", straightPath(20, 0, 5, 0.5)));
        assertThat(wrong.status()).isEqualTo(400);
        assertThat(wrong.code()).isEqualTo("wrong_position_count");
        assertThat(put(url + wind, editor, Map.of("positions", straightPath(11, 0, 5, 1))).status()).isEqualTo(200);
        assertThat(put(url + drum, editor, Map.of("positions", straightPath(20, 0, 8, 0.5))).status()).isEqualTo(200);

        JsonNode movements = get(base() + "/choreographies/" + choreo + "/movements", editor).json();
        assertThat(movements.size()).isEqualTo(2);
    }

    @Test
    void anAthleteCannotMoveInOverlappingChoreographies() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        UUID wind = createAthlete(editor, project, "Chiara", "C", "WIND");
        UUID other = createAthlete(editor, project, "Giulia", "G", "WIND");
        UUID a = createChoreography(editor, project, piece, 1, 10);
        UUID b = createChoreography(editor, project, piece, 8, 4);
        UUID c = createChoreography(editor, project, piece, 11, 4);

        put(base() + "/choreographies/" + a + "/movements/" + wind, editor, Map.of("positions", straightPath(11, 0, 5, 1)));
        Response overlap = put(base() + "/choreographies/" + b + "/movements/" + wind, editor,
                Map.of("positions", straightPath(5, 0, 5, 1)));
        assertThat(overlap.status()).isEqualTo(409);
        assertThat(overlap.code()).isEqualTo("overlapping_movement");
        // A different athlete can move during the overlap; the same athlete right after the first one.
        assertThat(put(base() + "/choreographies/" + b + "/movements/" + other, editor,
                Map.of("positions", straightPath(5, 0, 7, 1))).status()).isEqualTo(200);
        assertThat(put(base() + "/choreographies/" + c + "/movements/" + wind, editor,
                Map.of("positions", straightPath(5, 10, 5, 1))).status()).isEqualTo(200);

        // Moving choreography c back over a is refused too.
        Response moved = put(base() + "/choreographies/" + c, editor,
                Map.of("name", "c", "startStep", 5, "lengthSteps", 4));
        assertThat(moved.status()).isEqualTo(409);
    }

    @Test
    void changingLengthResamplesMovementsKeepingEndpoints() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        UUID wind = createAthlete(editor, project, "Chiara", "C", "WIND");
        UUID choreo = createChoreography(editor, project, piece, 1, 4);
        put(base() + "/choreographies/" + choreo + "/movements/" + wind, editor,
                Map.of("positions", straightPath(5, 0, 5, 2)));

        Response updated = put(base() + "/choreographies/" + choreo, editor,
                Map.of("name", "x", "startStep", 1, "lengthSteps", 8));
        assertThat(updated.status()).isEqualTo(200);
        JsonNode positions = get(base() + "/choreographies/" + choreo + "/movements", editor).json()
                .get(0).path("positions");
        assertThat(positions.size()).isEqualTo(9);
        assertThat(positions.get(0).path("x").asDouble()).isEqualTo(0.0);
        assertThat(positions.get(8).path("x").asDouble()).isEqualTo(8.0);
        assertThat(positions.get(4).path("x").asDouble()).isEqualTo(4.0);

        // Switching winds to the fast pace: 8 slow steps = 15 fast steps = 16 positions.
        put(base() + "/choreographies/" + choreo, editor,
                Map.of("name", "x", "startStep", 1, "lengthSteps", 8, "windPace", "FAST"));
        JsonNode fast = get(base() + "/choreographies/" + choreo + "/movements", editor).json()
                .get(0).path("positions");
        assertThat(fast.size()).isEqualTo(16);
    }

    @Test
    void flagBearersMoveOnlyInPiecesWhereTheyAreInvolved() throws Exception {
        UUID flag = createAthlete(editor, project, "Sara", "S", "FLAG_BEARER");
        UUID notInvolved = createPiece(editor, project, "BOTH", false);
        UUID involved = createPiece(editor, project, "BOTH", true);
        UUID c1 = createChoreography(editor, project, notInvolved, 1, 4);
        UUID c2 = createChoreography(editor, project, involved, 1, 4);
        // Flag bearers march at fast pace: 4 slow steps = 7 fast = 8 positions.
        Response refused = put(base() + "/choreographies/" + c1 + "/movements/" + flag, editor,
                Map.of("positions", straightPath(8, 0, 3, 0.5)));
        assertThat(refused.code()).isEqualTo("flag_bearers_not_involved");
        assertThat(put(base() + "/choreographies/" + c2 + "/movements/" + flag, editor,
                Map.of("positions", straightPath(8, 0, 3, 0.5))).status()).isEqualTo(200);
    }

    @Test
    void explicitFacingIsStored() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        UUID wind = createAthlete(editor, project, "Chiara", "C", "WIND");
        UUID choreo = createChoreography(editor, project, piece, 1, 1);
        Response r = put(base() + "/choreographies/" + choreo + "/movements/" + wind, editor, Map.of("positions",
                List.of(Map.of("x", 0, "y", 5), Map.of("x", 0, "y", 4, "facing", 90))));
        assertThat(r.status()).isEqualTo(200);
        JsonNode positions = get(base() + "/choreographies/" + choreo + "/movements", editor).json()
                .get(0).path("positions");
        assertThat(positions.get(1).path("facing").asDouble()).isEqualTo(90.0);
        // Only x, y and (when set) facing are serialized.
        assertThat(positions.get(0).propertyNames()).containsExactlyInAnyOrder("x", "y");
        assertThat(positions.get(1).propertyNames()).containsExactlyInAnyOrder("x", "y", "facing");
        assertThat(positions.get(0).path("facing").isNull() || positions.get(0).path("facing").isMissingNode()).isTrue();
    }

    @Test
    void deletingAPieceDeletesItsChoreographies() throws Exception {
        UUID piece = createPiece(editor, project, "BOTH", false);
        UUID choreo = createChoreography(editor, project, piece, 1, 4);
        assertThat(delete(base() + "/pieces/" + piece, editor).status()).isEqualTo(204);
        assertThat(get(base() + "/choreographies/" + choreo + "/movements", editor).status()).isEqualTo(404);
    }
}
