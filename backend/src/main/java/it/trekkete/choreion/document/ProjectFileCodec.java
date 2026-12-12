package it.trekkete.choreion.document;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.stereotype.Component;

import it.trekkete.choreion.common.ApiException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Reads and writes .choreion files: a ZIP archive (like .docx) with {@code manifest.json} and
 * {@code project.json}. Unknown entries are ignored so that newer files with extra content (e.g.
 * audio) can still be opened. See docs/file-format.md.
 */
@Component
public class ProjectFileCodec {

    public static final String FORMAT = "choreion-project";
    public static final String MANIFEST = "manifest.json";
    public static final String PROJECT = "project.json";
    public static final String MEDIA_TYPE = "application/vnd.choreion.project+zip";
    public static final String EXTENSION = ".choreion";

    private static final long MAX_ENTRY_BYTES = 100L * 1024 * 1024;

    private final JsonMapper json;
    private final Clock clock;
    private final String appVersion;

    public ProjectFileCodec(JsonMapper json, Clock clock, ObjectProvider<BuildProperties> buildProperties) {
        this.json = json;
        this.clock = clock;
        BuildProperties props = buildProperties.getIfAvailable();
        this.appVersion = props != null ? props.getVersion() : "unknown";
    }

    public record Manifest(String format, int schemaVersion, String appVersion, Instant exportedAt) {
    }

    /** Content of a .choreion archive: the document and the media entries (audio, D73). */
    public record ProjectFile(ProjectDocument document, java.util.Map<String, byte[]> media) {
    }

    public byte[] write(ProjectDocument document) {
        return write(document, java.util.Map.of());
    }

    public byte[] write(ProjectDocument document, java.util.Map<String, byte[]> media) {
        Manifest manifest = new Manifest(FORMAT, ProjectDocument.SCHEMA_VERSION, appVersion, Instant.now(clock));
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes, StandardCharsets.UTF_8)) {
            zip.putNextEntry(new ZipEntry(MANIFEST));
            zip.write(json.writerWithDefaultPrettyPrinter().writeValueAsBytes(manifest));
            zip.closeEntry();
            zip.putNextEntry(new ZipEntry(PROJECT));
            zip.write(json.writerWithDefaultPrettyPrinter().writeValueAsBytes(document));
            zip.closeEntry();
            for (var entry : new java.util.TreeMap<>(media).entrySet()) {
                zip.putNextEntry(new ZipEntry(entry.getKey()));
                zip.write(entry.getValue());
                zip.closeEntry();
            }
        } catch (IOException e) {
            throw new IllegalStateException("Cannot write project file", e);
        }
        return bytes.toByteArray();
    }

    public ProjectDocument read(InputStream input) {
        return readFile(input).document();
    }

    public ProjectFile readFile(InputStream input) {
        java.util.Map<String, byte[]> media = new java.util.HashMap<>();
        byte[] manifestBytes = null;
        byte[] projectBytes = null;
        try (ZipInputStream zip = new ZipInputStream(input, StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (entry.getName().equals(MANIFEST)) {
                    manifestBytes = readLimited(zip);
                } else if (entry.getName().equals(PROJECT)) {
                    projectBytes = readLimited(zip);
                } else if (entry.getName().startsWith("audio/") && !entry.getName().contains("..")) {
                    media.put(entry.getName(), readLimited(zip));
                }
            }
        } catch (IOException e) {
            throw invalid("not a valid .choreion archive");
        }
        if (manifestBytes == null || projectBytes == null) {
            throw invalid("missing " + (manifestBytes == null ? MANIFEST : PROJECT));
        }
        try {
            Manifest manifest = json.readValue(manifestBytes, Manifest.class);
            if (!FORMAT.equals(manifest.format())) {
                throw invalid("unknown format " + manifest.format());
            }
            if (manifest.schemaVersion() < 1 || manifest.schemaVersion() > ProjectDocument.SCHEMA_VERSION) {
                throw ApiException.badRequest("unsupported_file_version", "File schema version "
                        + manifest.schemaVersion() + " is not supported by this version of Choreion");
            }
            JsonNode tree = json.readTree(projectBytes);
            if (manifest.schemaVersion() < 2) {
                migrateV1ToV2(tree);
            }
            return new ProjectFile(json.treeToValue(tree, ProjectDocument.class), media);
        } catch (JacksonException e) {
            throw invalid("malformed JSON: " + e.getOriginalMessage());
        }
    }

    /** Schema 1 → 2: pieces get {@code lengthSteps} (slow steps) computed from the old duration. */
    static void migrateV1ToV2(JsonNode root) {
        JsonNode pieces = root.path("pieces");
        if (!pieces.isArray()) {
            return;
        }
        for (JsonNode node : pieces) {
            if (node instanceof ObjectNode piece && piece.has("durationSeconds")) {
                double seconds = piece.path("durationSeconds").asDouble();
                int bpm = piece.path("bpm").asInt(120);
                piece.put("lengthSteps", Math.max(1, (int) Math.round(seconds * bpm / 120.0)));
                piece.remove("durationSeconds");
            }
        }
    }

    private static byte[] readLimited(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[64 * 1024];
        long total = 0;
        int n;
        while ((n = in.read(buffer)) > 0) {
            total += n;
            if (total > MAX_ENTRY_BYTES) {
                throw invalid("entry too large");
            }
            out.write(buffer, 0, n);
        }
        return out.toByteArray();
    }

    private static ApiException invalid(String why) {
        return ApiException.badRequest("invalid_file", "Invalid project file: " + why);
    }
}
