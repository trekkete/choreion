package it.trekkete.choreion.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.mail.MailService;

/**
 * Self-service password recovery by email. Requests never reveal whether an email is registered.
 */
@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final UserService userService;
    private final MailService mailService;
    private final AppSettingsService settings;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(UserRepository users, PasswordResetTokenRepository tokens,
            UserService userService, MailService mailService, AppSettingsService settings, Clock clock) {
        this.users = users;
        this.tokens = tokens;
        this.userService = userService;
        this.mailService = mailService;
        this.settings = settings;
        this.clock = clock;
    }

    @Transactional
    public void request(String email) {
        User user = users.findByEmail(UserService.normalizeEmail(email)).filter(User::isEnabled).orElse(null);
        if (user == null) {
            return;
        }
        if (!mailService.isConfigured()) {
            log.warn("Password reset requested but SMTP is not configured");
            return;
        }
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant expiresAt = Instant.now(clock).plus(settings.passwordResetTtl());
        tokens.save(new PasswordResetToken(user.getId(), sha256(token), expiresAt));
        String link = settings.publicUrl() + "/reset-password?token=" + token;
        try {
            mailService.send(user.getEmail(), "Choreion: reimpostazione password",
                    "Ciao " + user.getFullName() + ",\n\n"
                            + "per reimpostare la password di Choreion apri questo link (valido "
                            + settings.passwordResetTtl().toMinutes() + " minuti):\n\n" + link + "\n\n"
                            + "Se non hai richiesto tu la reimpostazione, ignora questa email.");
        } catch (ApiException e) {
            // Do not reveal delivery problems to the (anonymous) caller.
            log.warn("Password reset email could not be sent: {}", e.getMessage());
        }
    }

    @Transactional
    public void confirm(String token, String newPassword) {
        Instant now = Instant.now(clock);
        PasswordResetToken stored = tokens.findByTokenHash(sha256(token))
                .filter(t -> t.getUsedAt() == null && t.getExpiresAt().isAfter(now))
                .orElseThrow(() -> ApiException.badRequest("invalid_token", "Invalid or expired token"));
        stored.markUsed(now);
        userService.setPassword(stored.getUserId(), newPassword);
        // The link reached the address: it counts as confirmed (#94).
        users.findById(stored.getUserId()).filter(u -> !u.isEmailVerified()).ifPresent(u -> u.setEmailVerifiedAt(now));
    }

    /** Daily removal of tokens that can no longer be used. */
    @Scheduled(cron = "0 30 3 * * *")
    @Transactional
    public int cleanup() {
        int removed = tokens.deleteExpiredOrUsed(Instant.now(clock));
        if (removed > 0) {
            log.info("Removed {} expired or used password reset tokens", removed);
        }
        return removed;
    }

    static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
