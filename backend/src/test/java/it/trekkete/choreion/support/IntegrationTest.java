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

    /** Email and role in projects of the test users, for {@link #addMember}. */
    private static final Map<UUID, String[]> TEST_USERS = new java.util.concurrent.ConcurrentHashMap<>();

    /**
     * Creates a user and returns {id, email, token}. "ADMIN" creates an admin; "EDITOR" and "USER"
     * create a plain account that {@link #addMember} adds as editor or athlete (#91).
     */
    protected TestUser createUser(String role) throws Exception {
        String email = unique(role.toLowerCase()) + "@test.local";
        String global = role.equals("ADMIN") ? "ADMIN" : "USER";
        Response r = post("/api/admin/users", adminToken(),
                Map.of("email", email, "fullName", "User " + email, "role", global, "password", "password-123"));
        if (r.status() != 201) {
            throw new AssertionError("create user failed: " + r);
        }
        TEST_USERS.put(r.id(), new String[] {email, role.equals("EDITOR") ? "EDITOR" : "ATHLETE"});
        return new TestUser(r.id(), email, login(email, "password-123"));
    }

    /** A manual license (#92); {@code maxProjects} null = default of the plan. Returns its id. */
    protected UUID grantLicense(UUID userId, String plan, Integer maxProjects) throws Exception {
        Map<String, Object> body = new java.util.HashMap<>(Map.of("userId", userId, "plan", plan));
        if (maxProjects != null) {
            body.put("maxProjects", maxProjects);
        }
        Response r = post("/api/admin/licenses", adminToken(), body);
        if (r.status() != 201 && r.status() != 200) {
            throw new AssertionError("grant license failed: " + r);
        }
        return r.id();
    }

    protected UUID createProject(String admin) throws Exception {
        Response r = post("/api/projects", admin, Map.of("name", unique("project")));
        if (r.status() != 201) {
            throw new AssertionError("create project failed: " + r);
        }
        return r.id();
    }

    /** The owner adds a test user with the role chosen at {@link #createUser}. */
    protected void addMember(String owner, UUID projectId, UUID userId) throws Exception {
        String[] user = TEST_USERS.get(userId);
        addMember(owner, projectId, user[0], user[1]);
    }

    protected void addMember(String owner, UUID projectId, String email, String role) throws Exception {
        Response r = post("/api/projects/" + projectId + "/members", owner, Map.of("email", email, "role", role));
        if (r.status() != 201) {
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
                "section", section, "bpm", 120, "lengthSteps", 17, "flagBearersInvolved", flagBearers));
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
