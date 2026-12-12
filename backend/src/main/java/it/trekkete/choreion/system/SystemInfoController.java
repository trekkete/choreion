package it.trekkete.choreion.system;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public, unauthenticated endpoint exposing the running application version.
 */
@RestController
@RequestMapping("/api/system")
public class SystemInfoController {

    private final String version;

    public SystemInfoController(ObjectProvider<BuildProperties> buildProperties) {
        BuildProperties props = buildProperties.getIfAvailable();
        this.version = props != null ? props.getVersion() : "unknown";
    }

    @GetMapping("/info")
    public SystemInfo info() {
        return new SystemInfo("choreion", version);
    }

    public record SystemInfo(String name, String version) {
    }
}
