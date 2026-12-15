package it.trekkete.choreion.license;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.license.LicenseDtos.CreateRequest;
import it.trekkete.choreion.license.LicenseDtos.EntitlementDto;
import it.trekkete.choreion.license.LicenseDtos.LicenseDto;
import it.trekkete.choreion.license.LicenseDtos.SettingsDto;
import it.trekkete.choreion.license.LicenseDtos.UpdateRequest;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;

/**
 * Licenses (#42, D76): manual assignment by admins and the resulting entitlement, which
 * {@link it.trekkete.choreion.project.ProjectPlans} enforces on projects (#92).
 */
@Service
public class LicenseService {

    private final LicenseRepository licenses;
    private final UserRepository users;
    private final AppSettingsService settings;
    private final Clock clock;

    public LicenseService(LicenseRepository licenses, UserRepository users, AppSettingsService settings,
            Clock clock) {
        this.licenses = licenses;
        this.users = users;
        this.settings = settings;
        this.clock = clock;
    }

    public SettingsDto settings() {
        return new SettingsDto(settings.trialDays(), settings.silverMaxProjects());
    }

    /** Projects allowed by a license (null = unlimited). */
    public Integer maxProjects(License license) {
        if (license.getMaxProjects() != null) {
            return license.getMaxProjects();
        }
        return license.getPlan() == LicensePlan.GOLD ? null : settings.silverMaxProjects();
    }

    @Transactional(readOnly = true)
    public List<LicenseDto> list(boolean activeOnly) {
        Instant now = Instant.now(clock);
        Map<UUID, User> byId = users.findAll().stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return licenses.findAllByOrderByCreatedAtDesc().stream()
                .filter(l -> !activeOnly || l.statusAt(now) == LicenseStatus.ACTIVE)
                .map(l -> toDto(l, byId.get(l.getUserId()), now))
                .toList();
    }

    @Transactional
    public LicenseDto create(CreateRequest request, UUID adminId) {
        User user = users.findById(request.userId()).orElseThrow(() -> ApiException.notFound("User"));
        Instant now = Instant.now(clock);
        Instant startsAt = request.startsAt() != null ? request.startsAt() : now;
        Instant endsAt = request.endsAt();
        if (endsAt == null && request.plan() == LicensePlan.TRIAL) {
            endsAt = startsAt.plus(Duration.ofDays(settings.trialDays()));
        }
        License license = new License(UUID.randomUUID(), user.getId(), request.plan(), LicenseSource.MANUAL,
                startsAt, adminId, now);
        apply(license, request.plan(), startsAt, endsAt, request.maxProjects(), request.note());
        return toDto(licenses.save(license), user, now);
    }

    @Transactional
    public LicenseDto update(UUID id, UpdateRequest request) {
        License license = manual(id);
        Instant now = Instant.now(clock);
        apply(license, request.plan(), request.startsAt(), request.endsAt(), request.maxProjects(), request.note());
        license.touch(now);
        return toDto(license, users.findById(license.getUserId()).orElse(null), now);
    }

    /** A free GOLD license without end, e.g. for the first admin (#92). */
    @Transactional
    public void grantPerpetualGold(UUID userId, String note) {
        Instant now = Instant.now(clock);
        License license = new License(UUID.randomUUID(), userId, LicensePlan.GOLD, LicenseSource.MANUAL, now, null,
                now);
        apply(license, LicensePlan.GOLD, now, null, null, note);
        licenses.save(license);
    }

    /** Whether the user can still start the free trial: once per account, and not with a license (#94). */
    @Transactional(readOnly = true)
    public boolean trialAvailable(UUID userId) {
        return licenses.findByUserId(userId).stream().noneMatch(l -> l.getPlan() == LicensePlan.TRIAL)
                && entitlement(userId).isEmpty();
    }

    /** The user starts the trial themselves (#94): works as SILVER for the configured days. */
    @Transactional
    public void startTrial(UUID userId) {
        if (!trialAvailable(userId)) {
            throw ApiException.conflict("trial_not_available", "The trial was already used or a license is active");
        }
        Instant now = Instant.now(clock);
        License license = new License(UUID.randomUUID(), userId, LicensePlan.TRIAL, LicenseSource.SELF, now, userId,
                now);
        apply(license, LicensePlan.TRIAL, now, now.plus(Duration.ofDays(settings.trialDays())), null,
                "Prova attivata dall'utente");
        licenses.save(license);
    }

    /** Ends a manual license now (kept in the history as revoked). */
    @Transactional
    public LicenseDto revoke(UUID id) {
        License license = manual(id);
        Instant now = Instant.now(clock);
        if (license.getRevokedAt() == null) {
            license.setRevokedAt(now);
            license.setAutoRenew(false);
            license.touch(now);
        }
        return toDto(license, users.findById(license.getUserId()).orElse(null), now);
    }

    /** Best active license of the user: GOLD/unlimited first, then the most projects, then the latest end. */
    @Transactional(readOnly = true)
    public Optional<EntitlementDto> entitlement(UUID userId) {
        Instant now = Instant.now(clock);
        Comparator<License> best = Comparator
                .comparing((License l) -> maxProjects(l) == null ? Integer.MAX_VALUE : maxProjects(l))
                .thenComparing(l -> l.getEndsAt() == null ? Instant.MAX : l.getEndsAt());
        return licenses.findByUserId(userId).stream()
                .filter(l -> l.statusAt(now) == LicenseStatus.ACTIVE)
                .max(best)
                .map(l -> new EntitlementDto(l.getPlan(), maxProjects(l), l.getEndsAt()));
    }

    private License manual(UUID id) {
        License license = licenses.findById(id).orElseThrow(() -> ApiException.notFound("License"));
        // Manual licenses and trials started by the user can be managed; paid ones only by the provider.
        if (license.getSource() == LicenseSource.PAYMENT) {
            throw ApiException.conflict("license_not_manual",
                    "Licenses from the payment provider are managed by the provider");
        }
        return license;
    }

    private static void apply(License license, LicensePlan plan, Instant startsAt, Instant endsAt,
            Integer maxProjects, String note) {
        if (endsAt != null && !endsAt.isAfter(startsAt)) {
            throw ApiException.badRequest("invalid_license_period", "The end must be after the start");
        }
        if (plan == LicensePlan.GOLD && maxProjects != null) {
            throw ApiException.badRequest("invalid_license_limit", "GOLD licenses have no project limit");
        }
        license.setPlan(plan);
        license.setStartsAt(startsAt);
        license.setEndsAt(endsAt);
        license.setMaxProjects(maxProjects);
        license.setNote(note == null || note.isBlank() ? null : note.trim());
    }

    private LicenseDto toDto(License l, User user, Instant now) {
        return new LicenseDto(l.getId(), l.getUserId(), user != null ? user.getEmail() : null,
                user != null ? user.getFullName() : null, l.getPlan(), l.getSource(), l.statusAt(now),
                maxProjects(l), l.getMaxProjects(), l.getStartsAt(), l.getEndsAt(), l.isAutoRenew(),
                l.getRevokedAt(), l.getNote(), l.getCreatedAt());
    }
}
