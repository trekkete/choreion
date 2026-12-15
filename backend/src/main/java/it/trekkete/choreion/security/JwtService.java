package it.trekkete.choreion.security;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import it.trekkete.choreion.common.ChoreionProperties;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.user.User;

/**
 * Issues and verifies HS256 access tokens. The subject is the user id.
 */
@Service
public class JwtService {

    static final String ISSUER = "choreion";

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final ChoreionProperties.Jwt config;
    private final Clock clock;
    private final AppSettingsService settings;

    public JwtService(ChoreionProperties properties, AppSettingsService settings, Clock clock) {
        this.config = properties.jwt();
        this.clock = clock;
        this.settings = settings;
        if (config == null || config.secret() == null || config.secret().length() < 32) {
            throw new IllegalStateException("choreion.jwt.secret (CHOREION_JWT_SECRET) must be at least 32 characters");
        }
        SecretKey key = new SecretKeySpec(config.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }

    public IssuedToken issue(User user) {
        Instant now = Instant.now(clock);
        Instant expiresAt = now.plus(settings.sessionTtl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedToken(token, expiresAt);
    }

    public JwtDecoder decoder() {
        return decoder;
    }

    public record IssuedToken(String token, Instant expiresAt) {
    }
}
