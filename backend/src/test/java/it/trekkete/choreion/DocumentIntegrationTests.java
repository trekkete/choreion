package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

import it.trekkete.choreion.support.IntegrationTest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

class DocumentIntegrationTests extends IntegrationTest {

    private String admin;
    private UUID project;
    private UUID wind;
    private UUID choreo;

    @BeforeEach
    void setUp() throws Exception {
        admin = adminToken();
        project = createProject(admin);
        lock(admin, project);
        wind = createAthlete(admin, project, "Chiara", "C", "WIND");
        createAthlete(admin, project, "Tommaso", "T", "PERCUSSION");
        UUID piece = createPiece(admin, project, "BOTH", false);
        choreo = createChoreography(admin, project, piece, 1, 4);
        put("/api/projects/" + project + "/choreographies/" + choreo + "/movements/" + wind, admin,
                Map.of("positions", straightPath(5, -2, 6, 1)));
    }

    private byte[] export(UUID projectId) throws Exception {
        MvcResult result = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/projects/" + projectId + "/export")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin)).andReturn();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(result.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION)).contains(".choreion");
        return result.getResponse().getContentAsByteArray();
    }

    private Response upload(String url, byte[] file) throws Exception {
        MvcResult result = mvc.perform(multipart(url)
                .file(new MockMultipartFile("file", "project.choreion", "application/zip", file))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin)).andReturn();
        return new Response(result.getResponse().getStatus(), result.getResponse().getContentAsString(), json);
    }

    /** The document without ids, for comparing projects whose ids were regenerated. */
    private JsonNode withoutIds(JsonNode document) {
        JsonNode copy = document.deepCopy();
        stripIds(copy);
        return copy;
    }

    private void stripIds(JsonNode node) {
        if (node instanceof ObjectNode object) {
            object.remove("id");
            object.remove("athleteId");
            object.values().forEach(this::stripIds);
        } else if (node.isArray()) {
            node.forEach(this::stripIds);
        }
    }

    @Test
    void exportThenImportAsNewProjectRecreatesTheSameContent() throws Exception {
        byte[] file = export(project);
        Response imported = upload("/api/projects/import", file);
        assertThat(imported.status()).isEqualTo(201);
        UUID copy = imported.id();
        assertThat(copy).isNotEqualTo(project);

        JsonNode original = get("/api/projects/" + project + "/document", admin).json();
        JsonNode recreated = get("/api/projects/" + copy + "/document", admin).json();
        assertThat(withoutIds(recreated)).isEqualTo(withoutIds(original));
        assertThat(recreated.path("pieces").get(0).path("choreographies").get(0).path("movements").get(0)
                .path("positions").size()).isEqualTo(5);
    }

    @Test
    void reimportingIntoTheSameProjectKeepsIdsAndMappings() throws Exception {
        TestUser user = createUser("USER");
        addMember(admin, project, user.id());
        put("/api/projects/" + project + "/members/" + user.id() + "/athlete", admin, Map.of("athleteId", wind));
        byte[] file = export(project);

        // Change things, then restore from the file.
        delete("/api/projects/" + project + "/choreographies/" + choreo + "/movements/" + wind, admin);
        Response replaced = upload("/api/projects/" + project + "/import", file);
        assertThat(replaced.status()).isEqualTo(200);

        JsonNode document = get("/api/projects/" + project + "/document", admin).json();
        assertThat(document.path("pieces").get(0).path("choreographies").get(0).path("id").asString())
                .isEqualTo(choreo.toString());
        assertThat(document.path("pieces").get(0).path("choreographies").get(0).path("movements").size())
                .isEqualTo(1);
        assertThat(get("/api/projects/" + project + "/my-athlete", user.token()).json().path("athleteId").asString())
                .isEqualTo(wind.toString());
    }

    @Test
    void importReplaceNeedsTheLock() throws Exception {
        byte[] file = export(project);
        delete("/api/projects/" + project + "/lock", admin);
        assertThat(upload("/api/projects/" + project + "/import", file).status()).isEqualTo(423);
    }

    @Test
    void invalidFilesAreRejected() throws Exception {
        Response notZip = upload("/api/projects/import", "hello".getBytes(StandardCharsets.UTF_8));
        assertThat(notZip.status()).isEqualTo(400);

        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
            zip.putNextEntry(new ZipEntry("manifest.json"));
            zip.write("{\"format\":\"choreion-project\",\"schemaVersion\":99}".getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
            zip.putNextEntry(new ZipEntry("project.json"));
            zip.write("{}".getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
        }
        Response future = upload("/api/projects/import", bytes.toByteArray());
        assertThat(future.status()).isEqualTo(400);
        assertThat(future.code()).isEqualTo("unsupported_file_version");
    }

    @Test
    void filesWithSchemaVersion1AreMigrated() throws Exception {
        String project = """
                {"project":{"id":"11111111-1111-1111-1111-111111111111","name":"Vecchio file","description":null,
                  "settings":{"fieldWidth":28,"fieldDepth":22,"snapStep":0.5,"gridVisible":true,"gridSize":2.5,
                  "categoryColors":{}}},
                 "athletes":[],
                 "pieces":[{"id":"22222222-2222-2222-2222-222222222222","name":"Brano","sortOrder":1,
                  "section":"BOTH","bpm":120,"durationSeconds":17.0,"meritClassOverride":null,
                  "flagBearersInvolved":false,"choreographies":[]}]}
                """;
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
            zip.putNextEntry(new ZipEntry("manifest.json"));
            zip.write("{\"format\":\"choreion-project\",\"schemaVersion\":1}".getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
            zip.putNextEntry(new ZipEntry("project.json"));
            zip.write(project.getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
        }
        Response imported = upload("/api/projects/import", bytes.toByteArray());
        assertThat(imported.status()).isEqualTo(201);
        JsonNode piece = get("/api/projects/" + imported.id() + "/document", admin).json().path("pieces").get(0);
        // 17 s at 120 BPM = 17 slow steps.
        assertThat(piece.path("lengthSteps").asInt()).isEqualTo(17);
        assertThat(piece.has("durationSeconds")).isFalse();
    }

    @Test
    void snapshotsCanBeRestored() throws Exception {
        Response snapshot = post("/api/projects/" + project + "/snapshots", admin, Map.of("name", "prima prova"));
        assertThat(snapshot.status()).isEqualTo(201);

        delete("/api/projects/" + project + "/athletes/" + wind, admin);
        assertThat(get("/api/projects/" + project + "/document", admin).json().path("athletes").size()).isEqualTo(1);

        Response list = get("/api/projects/" + project + "/snapshots", admin);
        assertThat(list.json().get(0).path("name").asString()).isEqualTo("prima prova");
        assertThat(list.json().get(0).path("createdBy").asString()).isEqualTo("Test Admin");

        Response restored = post("/api/projects/" + project + "/snapshots/" + snapshot.id() + "/restore", admin, null);
        assertThat(restored.status()).isEqualTo(200);
        JsonNode document = get("/api/projects/" + project + "/document", admin).json();
        assertThat(document.path("athletes").size()).isEqualTo(2);
        assertThat(document.path("pieces").get(0).path("choreographies").get(0).path("movements").get(0)
                .path("athleteId").asString()).isEqualTo(wind.toString());
    }
}
