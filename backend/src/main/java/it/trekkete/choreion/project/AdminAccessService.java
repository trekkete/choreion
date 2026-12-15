package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.mail.MailService;
import it.trekkete.choreion.project.ProjectAccessLogEntry.Action;
import it.trekkete.choreion.project.ProjectDtos.AccessLogDto;
import it.trekkete.choreion.project.ProjectDtos.AccessOverviewDto;
import it.trekkete.choreion.project.ProjectDtos.AccessRequestDto;
import it.trekkete.choreion.project.ProjectDtos.AdminProjectDto;
import it.trekkete.choreion.project.ProjectDtos.OwnerDto;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;

/**
 * Admin access to projects of others (D89): an admin sees only the list of projects (name, owner),
 * asks the owner with a reason, and once approved can open and edit the project until the access
 * expires (Configuration page, default 7 days) or the owner revokes it. Every step and every
 * opening of the project is logged and shown to the owner.
 */
@Service
@Transactional
public class AdminAccessService {

    private static final Logger log = LoggerFactory.getLogger(AdminAccessService.class);
    /** An opening is logged at most once an hour per access. */
    private static final Duration OPENED_EVERY = Duration.ofHours(1);

    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final ProjectAccessRequestRepository requests;
    private final ProjectAccessLogRepository accessLog;
    private final UserRepository users;
    private final AppSettingsService settings;
    private final MailService mail;
    private final Clock clock;

    public AdminAccessService(ProjectRepository projects, ProjectMemberRepository members,
            ProjectAccessRequestRepository requests, ProjectAccessLogRepository accessLog, UserRepository users,
            AppSettingsService settings, MailService mail, Clock clock) {
        this.projects = projects;
        this.members = members;
        this.requests = requests;
        this.accessLog = accessLog;
        this.users = users;
        this.settings = settings;
        this.mail = mail;
        this.clock = clock;
    }

    // ---------------------------------------------------------------- admin side

    @Transactional(readOnly = true)
    public List<AdminProjectDto> listForAdmin(AuthUser admin) {
        requireAdmin(admin);
        Instant now = Instant.now(clock);
        Map<UUID, ProjectAccessRequest> mine = new HashMap<>();
        requests.findAllByAdminIdAndStatusIn(admin.id(),
                List.of(AccessRequestStatus.PENDING, AccessRequestStatus.APPROVED))
                .stream().filter(r -> r.getStatus() == AccessRequestStatus.PENDING || r.isActive(now))
                .forEach(r -> mine.put(r.getProjectId(), r));
        Map<UUID, String> names = new HashMap<>();
        return projects.findAllByOrderByNameAsc().stream().map(p -> {
            User owner = users.findById(p.getOwnerId()).orElse(null);
            ProjectAccessRequest request = mine.get(p.getId());
            ProjectRole myRole = p.getOwnerId().equals(admin.id()) ? ProjectRole.OWNER
                    : members.findByProjectIdAndUserId(p.getId(), admin.id()).map(ProjectMember::getRole)
                            .orElse(request != null && request.isActive(now) ? ProjectRole.ADMIN : null);
            return new AdminProjectDto(p.getId(), p.getName(),
                    owner == null ? new OwnerDto(p.getOwnerId(), "?", null)
                            : new OwnerDto(owner.getId(), owner.getFullName(), owner.getEmail()),
                    p.getCreatedAt(), p.getUpdatedAt(), members.findAllByProjectId(p.getId()).size(), myRole,
                    request == null ? null : toDto(request, now, names));
        }).toList();
    }

    public AccessRequestDto request(AuthUser admin, UUID projectId, String reason) {
        requireAdmin(admin);
        Project project = projects.findById(projectId).orElseThrow(() -> ApiException.notFound("Project"));
        Instant now = Instant.now(clock);
        if (project.getOwnerId().equals(admin.id()) || members.existsByProjectIdAndUserId(projectId, admin.id())
                || requests.findActive(projectId, admin.id(), now).isPresent()) {
            throw ApiException.conflict("already_has_access", "You already have access to this project");
        }
        if (requests.existsByProjectIdAndAdminIdAndStatus(projectId, admin.id(), AccessRequestStatus.PENDING)) {
            throw ApiException.conflict("access_already_requested", "A request is already waiting for the owner");
        }
        ProjectAccessRequest request = requests.save(new ProjectAccessRequest(projectId, admin.id(), reason.strip(), now));
        accessLog.save(new ProjectAccessLogEntry(request, admin.id(), Action.REQUESTED, now));
        notifyOwner(project, admin, request.getReason());
        return toDto(request, now, new HashMap<>());
    }

    /** The admin gives up a pending request or ends an access early. */
    public void withdraw(AuthUser admin, UUID requestId) {
        ProjectAccessRequest request = requests.findById(requestId)
                .filter(r -> r.getAdminId().equals(admin.id()))
                .orElseThrow(() -> ApiException.notFound("Access request"));
        Instant now = Instant.now(clock);
        if (request.getStatus() == AccessRequestStatus.PENDING || request.isActive(now)) {
            request.close(AccessRequestStatus.WITHDRAWN, now);
            accessLog.save(new ProjectAccessLogEntry(request, admin.id(), Action.WITHDRAWN, now));
        }
    }

    // ---------------------------------------------------------------- owner side

    @Transactional(readOnly = true)
    public AccessOverviewDto overview(Project project) {
        Instant now = Instant.now(clock);
        Map<UUID, String> names = new HashMap<>();
        List<AccessRequestDto> list = requests.findAllByProjectIdOrderByRequestedAtDesc(project.getId()).stream()
                .map(r -> toDto(r, now, names)).toList();
        List<AccessLogDto> entries = accessLog.findTop100ByProjectIdOrderByAtDesc(project.getId()).stream()
                .map(e -> new AccessLogDto(e.getAt(), e.getAction(), name(e.getUserId(), names))).toList();
        return new AccessOverviewDto(list, entries, settings.adminAccessDays());
    }

    public void decide(AuthUser owner, Project project, UUID requestId, boolean approve) {
        ProjectAccessRequest request = ofProject(project, requestId);
        if (request.getStatus() != AccessRequestStatus.PENDING) {
            throw ApiException.conflict("access_request_closed", "The request was already decided");
        }
        Instant now = Instant.now(clock);
        if (approve) {
            request.approve(now, now.plus(Duration.ofDays(settings.adminAccessDays())));
            accessLog.save(new ProjectAccessLogEntry(request, owner.id(), Action.APPROVED, now));
        } else {
            request.close(AccessRequestStatus.DENIED, now);
            accessLog.save(new ProjectAccessLogEntry(request, owner.id(), Action.DENIED, now));
        }
    }

    public void revoke(AuthUser owner, Project project, UUID requestId) {
        ProjectAccessRequest request = ofProject(project, requestId);
        Instant now = Instant.now(clock);
        if (request.isActive(now)) {
            request.close(AccessRequestStatus.REVOKED, now);
            accessLog.save(new ProjectAccessLogEntry(request, owner.id(), Action.REVOKED, now));
        }
    }

    // ---------------------------------------------------------------- used by ProjectService

    /** Logs that an admin opened the project through an approved access (at most once an hour). */
    public void logOpened(AuthUser user, Project project) {
        if (!user.isAdmin() || project.getOwnerId().equals(user.id())
                || members.existsByProjectIdAndUserId(project.getId(), user.id())) {
            return;
        }
        Instant now = Instant.now(clock);
        requests.findActive(project.getId(), user.id(), now).ifPresent(r -> {
            if (!accessLog.existsByRequestIdAndActionAndAtAfter(r.getId(), Action.OPENED, now.minus(OPENED_EVERY))) {
                accessLog.save(new ProjectAccessLogEntry(r, user.id(), Action.OPENED, now));
            }
        });
    }

    @Transactional(readOnly = true)
    public Instant activeUntil(AuthUser admin, Project project) {
        return requests.findActive(project.getId(), admin.id(), Instant.now(clock))
                .map(ProjectAccessRequest::getExpiresAt).orElse(null);
    }

    @Transactional(readOnly = true)
    public int pendingCount(UUID projectId) {
        return (int) requests.findAllByProjectIdOrderByRequestedAtDesc(projectId).stream()
                .filter(r -> r.getStatus() == AccessRequestStatus.PENDING).count();
    }

    // ---------------------------------------------------------------- helpers

    private ProjectAccessRequest ofProject(Project project, UUID requestId) {
        return requests.findById(requestId).filter(r -> r.getProjectId().equals(project.getId()))
                .orElseThrow(() -> ApiException.notFound("Access request"));
    }

    private AccessRequestDto toDto(ProjectAccessRequest r, Instant now, Map<UUID, String> names) {
        return new AccessRequestDto(r.getId(), r.getProjectId(), r.getAdminId(), name(r.getAdminId(), names),
                r.getReason(), r.getStatus(), r.getRequestedAt(), r.getDecidedAt(), r.getExpiresAt(), r.isActive(now));
    }

    private String name(UUID userId, Map<UUID, String> cache) {
        if (userId == null) {
            return null;
        }
        return cache.computeIfAbsent(userId, id -> users.findById(id).map(User::getFullName).orElse("?"));
    }

    private void notifyOwner(Project project, AuthUser admin, String reason) {
        Optional<User> owner = users.findById(project.getOwnerId());
        if (owner.isEmpty() || !mail.isConfigured()) {
            return;
        }
        // After the commit: a mail failure must not undo the request.
        String to = owner.get().getEmail();
        String url = settings.publicUrl();
        int days = settings.adminAccessDays();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                sendNotice(to, url, days, project, admin, reason);
            }
        });
    }

    private void sendNotice(String to, String url, int days, Project project, AuthUser admin, String reason) {
        try {
            mail.send(to, "Choreion: richiesta di accesso a " + project.getName(),
                    admin.fullName() + " (amministratore di Choreion) chiede di accedere al tuo progetto \""
                            + project.getName() + "\".\n\nMotivo: " + reason + "\n\n"
                            + "Puoi approvare o rifiutare la richiesta da " + url + "/projects/"
                            + project.getId() + " (menu ⋮ → Accessi dell'amministrazione).\n"
                            + "Se approvi, l'accesso dura " + days
                            + " giorni e puoi revocarlo in qualsiasi momento.");
        } catch (RuntimeException e) {
            log.warn("Could not notify the owner of project {} about an access request: {}", project.getId(),
                    e.getMessage());
        }
    }

    private static void requireAdmin(AuthUser user) {
        if (!user.isAdmin()) {
            throw ApiException.forbidden();
        }
    }
}
