package it.trekkete.choreion.support;


import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import it.trekkete.choreion.TestcontainersConfiguration;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Base class for API tests against a real PostgreSQL (Testcontainers). The database is shared by
 * all test classes, so every test creates its own uniquely named data.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
public abstract class IntegrationTest {

    protected static final String ADMIN_EMAIL = "admin@test.local";
    protected static final String ADMIN_PASSWORD = "admin-password";
    private static final AtomicInteger COUNTER = new AtomicInteger();

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JsonMapper json;

    protected static String unique(String prefix) {
        return prefix + "-" + COUNTER.incrementAndGet() + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    // ------------------------------------------------------------------ HTTP helpers

    protected Response call(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        if (token != null) {
            request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        MvcResult result = mvc.perform(request).andReturn();
        return new Response(result.getResponse().getStatus(), result.getResponse().getContentAsString(), json);
    }

    protected Response get(String url, String token) throws Exception {
        return call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url), token, null);
    }

    protected Response post(String url, String token, Object body) throws Exception {
        return call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(url), token, body);
    }

    protected Response put(String url, String token, Object body) throws Exception {
        return call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(url), token, body);
    }

    protected Response delete(String url, String token) throws Exception {
        return call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete(url), token, null);
    }

    public record Response(int status, String body, JsonMapper mapper) {

        public JsonNode json() {
            return mapper.readTree(body);
        }

        public String code() {
            return json().path("code").asString();
        }

        public UUID id() {
            return UUID.fromString(json().path("id").asString());
        }
    }

    // ------------------------------------------------------------------ domain helpers

    protected String login(String email, String password) throws Exception {
        Response r = post("/api/auth/login", null, Map.of("email", email, "password", password));
        if (r.status() != 200) {
            throw new AssertionError("login failed: " + r);
        }
        return r.json().path("token").asString();
    }

    protected String adminToken() throws Exception {
        return login(ADMIN_EMAIL, ADMIN_PASSWORD);
    }

    /** Creates a user with the given role and returns {id, token}. */
    protected TestUser createUser(String role) throws Exception {
        String email = unique(role.toLowerCase()) + "@test.local";
        Response r = post("/api/admin/users", adminToken(),
                Map.of("email", email, "fullName", "User " + email, "role", role, "password", "password-123"));
        if (r.status() != 201) {
            throw new AssertionError("create user failed: " + r);
        }
        return new TestUser(r.id(), email, login(email, "password-123"));
    }

    protected UUID createProject(String admin) throws Exception {
        Response r = post("/api/projects", admin, Map.of("name", unique("project")));
        if (r.status() != 201) {
            throw new AssertionError("create project failed: " + r);
        }
        return r.id();
    }

    protected void addMember(String admin, UUID projectId, UUID userId) throws Exception {
        Response r = put("/api/projects/" + projectId + "/members/" + userId, admin, null);
        if (r.status() != 204) {
            throw new AssertionError("add member failed: " + r);
        }
    }

    protected void lock(String token, UUID projectId) throws Exception {
        Response r = post("/api/projects/" + projectId + "/lock", token, null);
        if (r.status() != 200) {
            throw new AssertionError("lock failed: " + r);
        }
    }

    protected UUID createAthlete(String token, UUID projectId, String name, String initial, String category)
            throws Exception {
        Response r = post("/api/projects/" + projectId + "/athletes", token,
                Map.of("name", name, "initial", initial, "category", category));
        if (r.status() != 201) {
            throw new AssertionError("create athlete failed: " + r);
        }
        return r.id();
    }

    protected UUID createPiece(String token, UUID projectId, String section, boolean flagBearers) throws Exception {
        Response r = post("/api/projects/" + projectId + "/pieces", token, Map.of("name", unique("piece"),
                "section", section, "bpm", 120, "durationSeconds", 17.0, "flagBearersInvolved", flagBearers));
        if (r.status() != 201) {
            throw new AssertionError("create piece failed: " + r);
        }
        return r.id();
    }

    protected UUID createChoreography(String token, UUID projectId, UUID pieceId, int start, int length)
            throws Exception {
        Response r = post("/api/projects/" + projectId + "/pieces/" + pieceId + "/choreographies", token,
                Map.of("name", unique("coreo"), "startStep", start, "lengthSteps", length));
        if (r.status() != 201) {
            throw new AssertionError("create choreography failed: " + r);
        }
        return r.id();
    }

    /** A straight path with {@code count} positions. */
    protected static List<Map<String, Object>> straightPath(int count, double x0, double y0, double dx) {
        return java.util.stream.IntStream.range(0, count)
                .mapToObj(i -> Map.<String, Object>of("x", x0 + dx * i, "y", y0))
                .toList();
    }

    public record TestUser(UUID id, String email, String token) {
    }

}
