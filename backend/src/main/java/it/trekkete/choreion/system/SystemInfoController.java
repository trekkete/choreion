package it.trekkete.choreion.system;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.info.BuildProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public, unauthenticated endpoint exposing the running application version and where the user
 * guide is published (separate site, repository choreion-docs; null if not configured).
 */
@RestController
@RequestMapping("/api/system")
public class SystemInfoController {

    private final String version;
    private final String guideUrl;

    public SystemInfoController(ObjectProvider<BuildProperties> buildProperties,
            @Value("${choreion.guide-url:}") String guideUrl) {
        BuildProperties props = buildProperties.getIfAvailable();
        this.version = props != null ? props.getVersion() : "unknown";
        String trimmed = guideUrl == null ? "" : guideUrl.strip().replaceAll("/+$", "");
        this.guideUrl = trimmed.isEmpty() ? null : trimmed;
    }

    @GetMapping("/info")
    public SystemInfo info() {
        return new SystemInfo("choreion", version, guideUrl);
    }

    public record SystemInfo(String name, String version, String guideUrl) {
    }
}
