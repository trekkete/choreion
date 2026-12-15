package it.trekkete.choreion.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.mail.MailService;
import it.trekkete.choreion.project.EditLockService;
import it.trekkete.choreion.project.ProjectRepository;
import it.trekkete.choreion.settings.AppSettingsService;

/**
 * Public registration (#94, D92): anyone can create an account when the administrator has opened
 * registration and email works. The account is usable only once the address is confirmed with the
 * link sent by email (a password reset confirms it too). The answer never reveals whether an address
 * is already registered: its owner gets an email instead. Accepting the terms of use and privacy
 * notice (version {@link Terms#VERSION}) and declaring the minimum age are required and recorded.
 * Users can delete their own account.
 */
@Service
@Transactional
public class RegistrationService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationService.class);
    private static final Duration LINK_VALIDITY = Duration.ofDays(2);
    /** Where to go after confirming: only an invitation of this app. */
    private static final Pattern NEXT = Pattern.compile("^/invite/[A-Za-z0-9_-]{1,100}$");

    private final UserRepository users;
    private final EmailVerificationTokenRepository tokens;
    private final ProjectRepository projects;
    private final EditLockService locks;
    private final PasswordEncoder passwordEncoder;
    private final MailService mail;
    private final AppSettingsService settings;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public RegistrationService(UserRepository users, EmailVerificationTokenRepository tokens,
            ProjectRepository projects, EditLockService locks, PasswordEncoder passwordEncoder, MailService mail,
            AppSettingsService settings, Clock clock) {
        this.users = users;
        this.tokens = tokens;
        this.projects = projects;
        this.locks = locks;
        this.passwordEncoder = passwordEncoder;
        this.mail = mail;
        this.settings = settings;
        this.clock = clock;
    }

    public void register(UserRequests.Register request) {
        if (!settings.registrationEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "registration_closed", "Registration is not open");
        }
        if (!mail.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "registration_unavailable",
                    "Registration needs email, which is not configured");
        }
        if (!request.acceptTerms() || !request.ageConfirmed()) {
            throw ApiException.badRequest("terms_required", "Accept the terms and confirm the age");
        }
        if (!Terms.VERSION.equals(request.termsVersion())) {
            throw ApiException.badRequest("terms_outdated", "The terms changed: reload the page");
        }
        String email = UserService.normalizeEmail(request.email());
        String next = request.next() != null && NEXT.matcher(request.next()).matches() ? request.next() : null;
        User existing = users.findByEmail(email).orElse(null);
        if (existing != null) {
            // Same answer as a new account; the owner of the address is told instead.
            afterCommit(() -> send(email, "Choreion: hai già un account",
                    "Ciao,\n\nqualcuno (forse tu) ha provato a registrarsi su Choreion con questo indirizzo, che ha "
                            + "già un account.\nPer entrare vai su " + settings.publicUrl() + "/login; se non ricordi "
                            + "la password usa \"Password dimenticata?\".\n\nSe non sei stato tu, ignora questa email."));
            return;
        }
        Instant now = Instant.now(clock);
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode(request.password()),
                request.fullName().trim(), Role.USER, now);
        user.acceptTerms(Terms.VERSION, now);
        users.save(user);
        sendVerification(user, next);
    }

    /** Sends a new link to an account not confirmed yet; silent otherwise. */
    public void resend(String rawEmail, String next) {
        String email = UserService.normalizeEmail(rawEmail);
        users.findByEmail(email).filter(u -> !u.isEmailVerified() && u.isEnabled()).ifPresent(u -> sendVerification(u,
                next != null && NEXT.matcher(next).matches() ? next : null));
    }

    public void verify(String token) {
        Instant now = Instant.now(clock);
        EmailVerificationToken stored = tokens.findByTokenHash(sha256(token))
                .filter(t -> t.getUsedAt() == null && t.getExpiresAt().isAfter(now))
                .orElseThrow(() -> ApiException.badRequest("invalid_token", "Invalid or expired link"));
        stored.markUsed(now);
        users.findById(stored.getUserId()).ifPresent(u -> {
            if (!u.isEmailVerified()) {
                u.setEmailVerifiedAt(now);
            }
        });
    }

    /** The user deletes their own account (password confirmed). Projects they own must go first. */
    public void deleteOwnAccount(UUID userId, String password) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw ApiException.badRequest("wrong_password", "Current password is wrong");
        }
        if (projects.existsByOwnerId(userId)) {
            throw ApiException.conflict("user_owns_projects", "Delete your projects first");
        }
        if (user.getRole() == Role.ADMIN && users.countByRoleAndEnabledTrue(Role.ADMIN) <= 1) {
            throw ApiException.badRequest("last_admin", "At least one active admin must remain");
        }
        locks.releaseAll(userId);
        users.delete(user);
    }

    private void sendVerification(User user, String next) {
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        tokens.save(new EmailVerificationToken(user.getId(), sha256(token), Instant.now(clock).plus(LINK_VALIDITY)));
        String link = settings.publicUrl() + "/verify-email?token=" + token + (next == null ? "" : "&next=" + next);
        String to = user.getEmail();
        String name = user.getFullName();
        afterCommit(() -> send(to, "Choreion: conferma il tuo indirizzo email",
                "Ciao " + name + ",\n\nper completare la registrazione a Choreion apri questo link (vale "
                        + LINK_VALIDITY.toDays() + " giorni):\n\n" + link + "\n\n"
                        + "Se non ti sei registrato tu, ignora questa email: l'account non verrà attivato."));
    }

    private void send(String to, String subject, String body) {
        try {
            mail.send(to, subject, body);
        } catch (RuntimeException e) {
            log.warn("Registration email could not be sent: {}", e.getMessage());
        }
    }

    private static void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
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
