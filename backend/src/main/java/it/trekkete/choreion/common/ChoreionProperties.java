package it.trekkete.choreion.common;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Application configuration under the {@code choreion.*} prefix (see application.yml).
 */
@ConfigurationProperties(prefix = "choreion")
public record ChoreionProperties(
        BootstrapAdmin bootstrapAdmin,
        Jwt jwt,
        String encryptionKey,
        String publicUrl,
        Duration lockTtl,
        Duration passwordResetTtl) {

    public record BootstrapAdmin(String email, String password, String fullName) {
    }

    public record Jwt(String secret, Duration ttl) {
    }
}
