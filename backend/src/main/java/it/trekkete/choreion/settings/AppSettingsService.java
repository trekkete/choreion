package it.trekkete.choreion.settings;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Function;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ChoreionProperties;

/**
 * Application configuration editable by the administrator (#51). Each value is, in order: the one
 * saved from the admin page, else the environment variable (application.yml), else the built-in
 * default. Values are cached in memory (single backend instance) and apply immediately.
 */
@Service
public class AppSettingsService {

    public static final int DEFAULT_LOGIN_FAILURES_PER_EMAIL = 5;
    public static final int DEFAULT_LOGIN_FAILURES_PER_CLIENT = 20;
    public static final int DEFAULT_RESET_REQUESTS_PER_EMAIL = 3;
    public static final int DEFAULT_AUDIO_MAX_MB = 20;
    public static final int DEFAULT_TRIAL_DAYS = 7;
    public static final int DEFAULT_SILVER_MAX_PROJECTS = 1;
    public static final int DEFAULT_ADMIN_ACCESS_DAYS = 7;
    public static final int DEFAULT_INVITE_DAYS = 14;
    /** Hard limit of any upload (nginx and Spring multipart are set to 50 MB). */
    public static final int UPLOAD_LIMIT_MB = 45;

    private final AppSettingsRepository repository;
    private final Clock clock;
    private final AppSettingsDto.Values defaults;
    private final AtomicReference<AppSettingsDto.Values> stored = new AtomicReference<>();

    public AppSettingsService(AppSettingsRepository repository, ChoreionProperties properties, Clock clock) {
        this.repository = repository;
        this.clock = clock;
        this.defaults = new AppSettingsDto.Values(
                trimUrl(properties.publicUrl() == null ? "http://localhost:8080" : properties.publicUrl()),
                trimUrl(properties.guideUrl()),
                minutes(properties.jwt() == null ? null : properties.jwt().ttl(), 12 * 60),
                properties.lockTtl() == null ? 120 : (int) properties.lockTtl().toSeconds(),
                minutes(properties.passwordResetTtl(), 60),
                DEFAULT_LOGIN_FAILURES_PER_EMAIL,
                DEFAULT_LOGIN_FAILURES_PER_CLIENT,
                DEFAULT_RESET_REQUESTS_PER_EMAIL,
                DEFAULT_AUDIO_MAX_MB,
                DEFAULT_TRIAL_DAYS,
                DEFAULT_SILVER_MAX_PROJECTS,
                DEFAULT_ADMIN_ACCESS_DAYS,
                DEFAULT_INVITE_DAYS,
                false);
    }

    // ------------------------------------------------------------------ admin page

    @Transactional(readOnly = true)
    public AppSettingsDto.Response get() {
        AppSettings row = repository.findById(AppSettings.SINGLETON_ID).orElse(null);
        AppSettingsDto.Values values = row == null ? empty() : row.values();
        stored.set(values);
        return new AppSettingsDto.Response(values, defaults, effective(values), row == null ? null : row.getUpdatedAt());
    }

    @Transactional
    public AppSettingsDto.Response save(AppSettingsDto.Values request, UUID by) {
        AppSettingsDto.Values clean = new AppSettingsDto.Values(trimUrl(request.publicUrl()),
                trimUrl(request.guideUrl()), request.sessionMinutes(), request.lockTtlSeconds(),
                request.passwordResetMinutes(), request.loginFailuresPerEmail(), request.loginFailuresPerClient(),
                request.resetRequestsPerEmail(), request.audioMaxMb(), request.trialDays(),
                request.silverMaxProjects(), request.adminAccessDays(), request.inviteDays(),
                request.registrationEnabled());
        AppSettings row = repository.findById(AppSettings.SINGLETON_ID).orElseGet(AppSettings::new);
        row.apply(clean, Instant.now(clock), by);
        repository.save(row);
        stored.set(clean);
        return new AppSettingsDto.Response(clean, defaults, effective(clean), row.getUpdatedAt());
    }

    // ------------------------------------------------------------------ values in use

    public String publicUrl() {
        return value(AppSettingsDto.Values::publicUrl);
    }

    /** Null when no guide site is configured. */
    public String guideUrl() {
        return value(AppSettingsDto.Values::guideUrl);
    }

    public Duration sessionTtl() {
        return Duration.ofMinutes(value(AppSettingsDto.Values::sessionMinutes));
    }

    public Duration lockTtl() {
        return Duration.ofSeconds(value(AppSettingsDto.Values::lockTtlSeconds));
    }

    public Duration passwordResetTtl() {
        return Duration.ofMinutes(value(AppSettingsDto.Values::passwordResetMinutes));
    }

    public int loginFailuresPerEmail() {
        return value(AppSettingsDto.Values::loginFailuresPerEmail);
    }

    public int loginFailuresPerClient() {
        return value(AppSettingsDto.Values::loginFailuresPerClient);
    }

    public int resetRequestsPerEmail() {
        return value(AppSettingsDto.Values::resetRequestsPerEmail);
    }

    public int audioMaxMb() {
        return value(AppSettingsDto.Values::audioMaxMb);
    }

    /** Length of the free trial (licenses, #42). */
    public int trialDays() {
        return value(AppSettingsDto.Values::trialDays);
    }

    /** Projects of the SILVER plan, also used by the trial (licenses, #42). */
    public int silverMaxProjects() {
        return value(AppSettingsDto.Values::silverMaxProjects);
    }

    /** How long an admin access approved by a project owner lasts (D89). */
    public int adminAccessDays() {
        return value(AppSettingsDto.Values::adminAccessDays);
    }

    /** How long an invitation link lasts (#93). */
    public int inviteDays() {
        return value(AppSettingsDto.Values::inviteDays);
    }

    /** Public registration (#94): off until the administrator opens it. */
    public boolean registrationEnabled() {
        return value(AppSettingsDto.Values::registrationEnabled);
    }

    // ------------------------------------------------------------------ helpers

    private <T> T value(Function<AppSettingsDto.Values, T> field) {
        AppSettingsDto.Values current = stored.get();
        if (current == null) {
            current = repository.findById(AppSettings.SINGLETON_ID).map(AppSettings::values).orElseGet(this::empty);
            stored.compareAndSet(null, current);
        }
        T own = field.apply(current);
        return own != null ? own : field.apply(defaults);
    }

    private AppSettingsDto.Values effective(AppSettingsDto.Values v) {
        return new AppSettingsDto.Values(
                or(v.publicUrl(), defaults.publicUrl()),
                or(v.guideUrl(), defaults.guideUrl()),
                or(v.sessionMinutes(), defaults.sessionMinutes()),
                or(v.lockTtlSeconds(), defaults.lockTtlSeconds()),
                or(v.passwordResetMinutes(), defaults.passwordResetMinutes()),
                or(v.loginFailuresPerEmail(), defaults.loginFailuresPerEmail()),
                or(v.loginFailuresPerClient(), defaults.loginFailuresPerClient()),
                or(v.resetRequestsPerEmail(), defaults.resetRequestsPerEmail()),
                or(v.audioMaxMb(), defaults.audioMaxMb()),
                or(v.trialDays(), defaults.trialDays()),
                or(v.silverMaxProjects(), defaults.silverMaxProjects()),
                or(v.adminAccessDays(), defaults.adminAccessDays()),
                or(v.inviteDays(), defaults.inviteDays()),
                or(v.registrationEnabled(), defaults.registrationEnabled()));
    }

    private AppSettingsDto.Values empty() {
        return new AppSettingsDto.Values(null, null, null, null, null, null, null, null, null, null, null, null, null, null);
    }

    private static <T> T or(T value, T fallback) {
        return value != null ? value : fallback;
    }

    private static int minutes(Duration d, int fallback) {
        return d == null ? fallback : (int) Math.max(1, d.toMinutes());
    }

    private static String trimUrl(String url) {
        if (url == null) {
            return null;
        }
        String trimmed = url.strip().replaceAll("/+$", "");
        return trimmed.isEmpty() ? null : trimmed;
    }
}
