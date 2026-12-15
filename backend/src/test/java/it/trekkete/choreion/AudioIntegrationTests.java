package it.trekkete.choreion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

import it.trekkete.choreion.support.IntegrationTest;
import tools.jackson.databind.JsonNode;

class AudioIntegrationTests extends IntegrationTest {

    private static final byte[] MP3 = "ID3 fake mp3 content".getBytes(StandardCharsets.UTF_8);

    private String admin;
    private UUID project;
    private UUID piece;

    @BeforeEach
    void setUp() throws Exception {
        admin = adminToken();
        project = createProject(admin);
        lock(admin, project);
        piece = createPiece(admin, project, "PERCUSSION", false);
    }

    private String audioUrl() {
        return "/api/projects/" + project + "/pieces/" + piece + "/audio";
    }

    private MvcResult upload(String token, String name, byte[] bytes) throws Exception {
        return mvc.perform(multipart(HttpMethod.PUT, audioUrl())
                .file(new MockMultipartFile("file", name, "application/octet-stream", bytes))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)).andReturn();
    }

    private MvcResult download(String token) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(audioUrl())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)).andReturn();
    }

    @Test
    void sizeLimitFollowsTheConfiguration() throws Exception {
        assertThat(put("/api/admin/settings", admin, java.util.Map.of("audioMaxMb", 1)).status()).isEqualTo(200);
        try {
            MvcResult tooBig = upload(admin, "big.mp3", new byte[1024 * 1024 + 1]);
            assertThat(tooBig.getResponse().getStatus()).isEqualTo(400);
            var body = json.readTree(tooBig.getResponse().getContentAsString());
            assertThat(body.path("code").asString()).isEqualTo("audio_too_large");
            assertThat(body.path("maxMb").asInt()).isEqualTo(1);
            assertThat(upload(admin, "small.mp3", MP3).getResponse().getStatus()).isEqualTo(200);
        } finally {
            put("/api/admin/settings", admin, new java.util.HashMap<>());
        }
    }

    @Test
    void uploadDownloadAndDelete() throws Exception {
        MvcResult uploaded = upload(admin, "Sepol.mp3", MP3);
        assertThat(uploaded.getResponse().getStatus()).isEqualTo(200);
        assertThat(json.readTree(uploaded.getResponse().getContentAsString()).path("mime").asString())
                .isEqualTo("audio/mpeg");

        // Members with view access can listen.
        TestUser user = createUser("USER");
        addMember(admin, project, user.id());
        MvcResult listened = download(user.token());
        assertThat(listened.getResponse().getStatus()).isEqualTo(200);
        assertThat(listened.getResponse().getContentType()).isEqualTo("audio/mpeg");
        assertThat(listened.getResponse().getContentAsByteArray()).isEqualTo(MP3);

        JsonNode listed = get("/api/projects/" + project + "/pieces", admin).json().get(0);
        assertThat(listed.path("audio").path("fileName").asString()).isEqualTo("Sepol.mp3");
        assertThat(listed.path("audio").path("sizeBytes").asInt()).isEqualTo(MP3.length);

        assertThat(upload(user.token(), "x.mp3", MP3).getResponse().getStatus()).isEqualTo(403);
        assertThat(delete(audioUrl(), admin).status()).isEqualTo(204);
        assertThat(download(admin).getResponse().getStatus()).isEqualTo(404);
    }

    @Test
    void rejectsUnsupportedFilesAndNeedsTheLock() throws Exception {
        assertThat(upload(admin, "notes.txt", MP3).getResponse().getStatus()).isEqualTo(400);
        delete("/api/projects/" + project + "/lock", admin);
        assertThat(upload(admin, "Sepol.mp3", MP3).getResponse().getStatus()).isEqualTo(423);
    }

    @Test
    void audioOffsetIsPartOfThePiece() throws Exception {
        Response r = put("/api/projects/" + project + "/pieces/" + piece, admin, Map.of("name", "Sepol", "section",
                "PERCUSSION", "bpm", 175, "lengthSteps", 21, "flagBearersInvolved", false, "audioOffsetMs", 50));
        assertThat(r.json().path("audioOffsetMs").asInt()).isEqualTo(50);
        assertThat(get("/api/projects/" + project + "/document", admin).json().path("pieces").get(0)
                .path("audioOffsetMs").asInt()).isEqualTo(50);
    }

    @Test
    void projectFilesCarryTheAudioAndVersionsKeepIt() throws Exception {
        upload(admin, "Sepol.mp3", MP3);
        MvcResult exported = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/projects/" + project + "/export").header(HttpHeaders.AUTHORIZATION, "Bearer " + admin))
                .andReturn();
        byte[] file = exported.getResponse().getContentAsByteArray();

        MvcResult imported = mvc.perform(multipart("/api/projects/import")
                .file(new MockMultipartFile("file", "p.choreion", "application/zip", file))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin)).andReturn();
        assertThat(imported.getResponse().getStatus()).isEqualTo(201);
        UUID copy = UUID.fromString(json.readTree(imported.getResponse().getContentAsString()).path("id").asString());
        JsonNode copiedPiece = get("/api/projects/" + copy + "/pieces", admin).json().get(0);
        assertThat(copiedPiece.path("audio").path("fileName").asString()).isEqualTo("Sepol.mp3");
        MvcResult copiedAudio = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/projects/" + copy + "/pieces/" + copiedPiece.path("id").asString() + "/audio")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin)).andReturn();
        assertThat(copiedAudio.getResponse().getContentAsByteArray()).isEqualTo(MP3);

        Response snapshot = post("/api/projects/" + project + "/snapshots", admin, Map.of("name", "con audio"));
        assertThat(post("/api/projects/" + project + "/snapshots/" + snapshot.id() + "/restore", admin, null).status())
                .isEqualTo(200);
        assertThat(download(admin).getResponse().getContentAsByteArray()).isEqualTo(MP3);
    }
}
