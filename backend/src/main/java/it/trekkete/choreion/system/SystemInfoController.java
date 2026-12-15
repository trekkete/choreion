package it.trekkete.choreion.system;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import it.trekkete.choreion.settings.AppSettingsService;

/**
 * Public, unauthenticated endpoint exposing the running application version and where the user
 * guide is published (separate site, repository choreion-docs; null if not configured).
 */
@RestController
@RequestMapping("/api/system")
public class SystemInfoController {

    private final String version;
    private final AppSettingsService settings;

    public SystemInfoController(ObjectProvider<BuildProperties> buildProperties, AppSettingsService settings) {
        BuildProperties props = buildProperties.getIfAvailable();
        this.version = props != null ? props.getVersion() : "unknown";
        this.settings = settings;
    }

    @GetMapping("/info")
    public SystemInfo info() {
        return new SystemInfo("choreion", version, settings.guideUrl(), settings.registrationEnabled(),
                it.trekkete.choreion.user.Terms.VERSION);
    }

    /** {@code registrationEnabled} and {@code termsVersion}: public registration (#94). */
    public record SystemInfo(String name, String version, String guideUrl, boolean registrationEnabled,
            String termsVersion) {
    }
}
