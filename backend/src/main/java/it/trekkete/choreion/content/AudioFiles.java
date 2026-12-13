package it.trekkete.choreion.content;

import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.common.ApiExceptionWithDetails;

/** Accepted audio formats and the rules for uploads (D73). */
public final class AudioFiles {

    private static final Map<String, String> EXTENSIONS = Map.of(
            "mp3", "audio/mpeg", "ogg", "audio/ogg", "oga", "audio/ogg", "wav", "audio/wav",
            "flac", "audio/flac", "m4a", "audio/mp4", "aac", "audio/aac", "webm", "audio/webm");

    private AudioFiles() {
    }

    /** MIME type of an upload from its file name (the browser-provided type is not trusted). */
    public static String mimeOf(String fileName) {
        String name = fileName == null ? "" : fileName.toLowerCase(Locale.ROOT);
        int dot = name.lastIndexOf('.');
        String mime = dot < 0 ? null : EXTENSIONS.get(name.substring(dot + 1));
        if (mime == null) {
            throw ApiException.badRequest("unsupported_audio", "Supported audio files: mp3, ogg, wav, flac, m4a, aac, webm");
        }
        return mime;
    }

    public static String extensionOf(String mime) {
        return EXTENSIONS.entrySet().stream().filter(e -> e.getValue().equals(mime)).map(Map.Entry::getKey)
                .sorted().findFirst().orElse("bin");
    }

    /** The limit is set on the Configuration page (AppSettingsService.audioMaxMb). */
    public static void checkSize(long size, int maxMb) {
        if (size <= 0 || size > (long) maxMb * 1024 * 1024) {
            throw new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "audio_too_large",
                    "Audio files must be at most " + maxMb + " MB", Map.of("maxMb", maxMb));
        }
    }
}
