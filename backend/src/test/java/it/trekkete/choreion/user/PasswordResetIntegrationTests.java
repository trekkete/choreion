package it.trekkete.choreion.user;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import it.trekkete.choreion.support.IntegrationTest;

class PasswordResetIntegrationTests extends IntegrationTest {

    @Autowired
    private PasswordResetTokenRepository tokens;

    @Autowired
    private PasswordResetService passwordReset;

    @Test
    void aValidTokenSetsTheNewPasswordOnlyOnce() throws Exception {
        TestUser user = createUser("USER");
        tokens.save(new PasswordResetToken(user.id(), PasswordResetService.sha256("raw-token"),
                Instant.now().plus(1, ChronoUnit.HOURS)));

        Response ok = post("/api/auth/password-reset/confirm", null,
                Map.of("token", "raw-token", "newPassword", "brand-new-pass"));
        assertThat(ok.status()).isEqualTo(204);
        assertThat(login(user.email(), "brand-new-pass")).isNotBlank();

        Response reused = post("/api/auth/password-reset/confirm", null,
                Map.of("token", "raw-token", "newPassword", "another-pass-1"));
        assertThat(reused.status()).isEqualTo(400);
    }

    @Test
    void cleanupRemovesExpiredAndUsedTokens() throws Exception {
        TestUser user = createUser("USER");
        PasswordResetToken used = new PasswordResetToken(user.id(), PasswordResetService.sha256(unique("used")),
                Instant.now().plus(1, ChronoUnit.HOURS));
        used.markUsed(Instant.now());
        tokens.save(used);
        tokens.save(new PasswordResetToken(user.id(), PasswordResetService.sha256(unique("old")),
                Instant.now().minus(1, ChronoUnit.HOURS)));
        PasswordResetToken valid = tokens.save(new PasswordResetToken(user.id(),
                PasswordResetService.sha256(unique("valid")), Instant.now().plus(1, ChronoUnit.HOURS)));

        assertThat(passwordReset.cleanup()).isGreaterThanOrEqualTo(2);
        assertThat(tokens.findAll()).extracting(PasswordResetToken::getUserId).contains(user.id());
        assertThat(tokens.findAll()).allMatch(t -> t.getUsedAt() == null && t.getExpiresAt().isAfter(Instant.now()));
        assertThat(tokens.findById(valid.getId())).isPresent();
    }

    @Test
    void expiredTokensAreRejected() throws Exception {
        TestUser user = createUser("USER");
        tokens.save(new PasswordResetToken(user.id(), PasswordResetService.sha256("old-token"),
                Instant.now().minus(1, ChronoUnit.MINUTES)));
        Response r = post("/api/auth/password-reset/confirm", null,
                Map.of("token", "old-token", "newPassword", "brand-new-pass"));
        assertThat(r.status()).isEqualTo(400);
    }
}
