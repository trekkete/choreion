package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.content.AthleteRepository;
import it.trekkete.choreion.project.ProjectAccess.Level;
import it.trekkete.choreion.project.ProjectDtos.AddMemberRequest;
import it.trekkete.choreion.project.ProjectDtos.MemberDto;
import it.trekkete.choreion.project.ProjectDtos.OwnerDto;
import it.trekkete.choreion.project.ProjectDtos.PlanDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectRequest;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;
import it.trekkete.choreion.user.UserService;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional
public class ProjectService {

    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final AthleteMappingRepository mappings;
    private final AthleteRepository athletes;
    private final UserRepository users;
    private final ProjectAccess access;
    private final AdminAccessService adminAccess;
    private final ProjectPlans plans;
    private final it.trekkete.choreion.license.LicenseService licenses;
    private final EditLockService locks;
    private final JsonMapper json;
    private final Clock clock;

    public ProjectService(ProjectRepository projects, ProjectMemberRepository members,
            AthleteMappingRepository mappings, AthleteRepository athletes, UserRepository users,
            ProjectAccess access, AdminAccessService adminAccess, ProjectPlans plans, it.trekkete.choreion.license.LicenseService licenses,
            EditLockService locks, JsonMapper json, Clock clock) {
        this.projects = projects;
        this.members = members;
        this.mappings = mappings;
        this.athletes = athletes;
        this.users = users;
        this.access = access;
        this.adminAccess = adminAccess;
        this.plans = plans;
        this.licenses = licenses;
        this.locks = locks;
        this.json = json;
        this.clock = clock;
    }

    // ---------------------------------------------------------------- projects

    @Transactional(readOnly = true)
    public List<ProjectDto> list(AuthUser user) {
        Map<UUID, Project> visible = new LinkedHashMap<>();
        projects.findAllForUser(user.id()).forEach(p -> visible.put(p.getId(), p));
        if (user.isAdmin()) {
            projects.findAllGrantedTo(user.id(), Instant.now(clock)).forEach(p -> visible.putIfAbsent(p.getId(), p));
        }
        return visible.values().stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(p -> toDto(p, user)).filter(p -> p.access() != null).toList();
    }

    /** Opening a project; an admin access is logged (D89). */
    public ProjectDto get(AuthUser user, UUID projectId) {
        Project project = access.requireView(user, projectId);
        adminAccess.logOpened(user, project);
        return toDto(project, user);
    }

    /** Anyone with an active license and room in the plan (#92); the creator owns the project. */
    public ProjectDto create(AuthUser user, ProjectRequest request) {
        plans.requireRoomForProject(user.id(), false);
        Project project = new Project(UUID.randomUUID(), user.id(), request.name().trim(),
                blankToNull(request.description()), writeSettings(ProjectSettings.defaults()), Instant.now(clock));
        return toDto(projects.save(project), user);
    }

    public ProjectDto update(AuthUser user, UUID projectId, ProjectRequest request) {
        Project project = locks.requireLock(user, projectId);
        project.setName(request.name().trim());
        project.setDescription(blankToNull(request.description()));
        project.touch(Instant.now(clock));
        return toDto(project, user);
    }

    public ProjectDto updateSettings(AuthUser user, UUID projectId, ProjectSettings settings) {
        Project project = locks.requireLock(user, projectId);
        project.setSettings(writeSettings(settings.normalized()));
        project.touch(Instant.now(clock));
        return toDto(project, user);
    }

    public void delete(AuthUser user, UUID projectId) {
        projects.delete(access.requireOwner(user, projectId));
    }

    /** The owner sets a project aside (or back) to stay within the plan (D88). */
    public ProjectDto setParked(AuthUser user, UUID projectId, boolean parked) {
        Project project = access.requireOwner(user, projectId);
        plans.setParked(project, parked);
        if (parked) {
            locks.releaseAllOf(projectId);
        }
        return toDto(project, user);
    }

    @Transactional(readOnly = true)
    public PlanDto plan(AuthUser user) {
        ProjectPlans.OwnerPlan plan = plans.planOf(user.id());
        return new PlanDto(plan.entitlement().map(e -> e.plan()).orElse(null), plan.maxProjects(),
                plan.entitlement().map(e -> e.endsAt()).orElse(null), plan.owned(), plan.active(),
                plan.roomForOneMore(), plan.roomForOneMore() && plan.filesAllowed(), plan.overLimit(),
                licenses.trialAvailable(user.id()));
    }

    /** The user starts the free trial (#94). */
    public PlanDto startTrial(AuthUser user) {
        licenses.startTrial(user.id());
        return plan(user);
    }

    public ProjectSettings readSettings(Project p) {
        return json.readValue(p.getSettings(), ProjectSettings.class).normalized();
    }

    public String writeSettings(ProjectSettings settings) {
        return json.writeValueAsString(settings);
    }

    public ProjectDto toDto(Project p, AuthUser user) {
        ProjectRole role = access.roleOf(user, p);
        ProjectPlans.OwnerPlan plan = plans.planOf(p.getOwnerId());
        BlockReason blocked = plans.blockReason(p, plan);
        Level level = !ProjectAccess.canSee(role, blocked) ? null
                : role.canEdit() && blocked == null ? Level.EDIT : Level.VIEW;
        Instant until = role == ProjectRole.ADMIN ? adminAccess.activeUntil(user, p) : null;
        int pending = role == ProjectRole.OWNER ? adminAccess.pendingCount(p.getId()) : 0;
        return new ProjectDto(p.getId(), p.getName(), p.getDescription(), readSettings(p), p.getCreatedAt(),
                p.getUpdatedAt(), level, role, owner(p.getOwnerId()), until, pending, blocked, p.isParked(),
                blocked == null && plan.filesAllowed());
    }

    OwnerDto owner(UUID ownerId) {
        return users.findById(ownerId).map(u -> new OwnerDto(u.getId(), u.getFullName(), u.getEmail()))
                .orElse(new OwnerDto(ownerId, "?", null));
    }

    // ---------------------------------------------------------------- members (#91)

    /** Owner first, then members by name. Visible to whoever can edit (for the athlete mapping). */
    @Transactional(readOnly = true)
    public List<MemberDto> listMembers(AuthUser user, UUID projectId) {
        Project project = access.requireEdit(user, projectId);
        Map<UUID, UUID> athleteByUser = new HashMap<>();
        mappings.findAllByProjectId(projectId).forEach(m -> athleteByUser.put(m.getUserId(), m.getAthleteId()));
        Map<UUID, ProjectRole> roleByUser = new HashMap<>();
        members.findAllByProjectId(projectId).forEach(m -> roleByUser.put(m.getUserId(), m.getRole()));
        roleByUser.put(project.getOwnerId(), ProjectRole.OWNER);
        return users.findAllById(roleByUser.keySet()).stream()
                .sorted(Comparator.comparing((User u) -> roleByUser.get(u.getId()) != ProjectRole.OWNER)
                        .thenComparing(User::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(u -> new MemberDto(u.getId(), u.getEmail(), u.getFullName(), roleByUser.get(u.getId()),
                        u.isEnabled(), athleteByUser.get(u.getId())))
                .toList();
    }

    /** The owner adds an existing account (until the invitations of #93). */
    public MemberDto addMember(AuthUser user, UUID projectId, AddMemberRequest request) {
        Project project = access.requireOwner(user, projectId);
        ProjectRole role = memberRole(request.role());
        User added = users.findByEmail(UserService.normalizeEmail(request.email()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "user_not_found", "No account with this email"));
        if (added.getId().equals(project.getOwnerId())) {
            throw ApiException.badRequest("already_owner", "The owner is already in the project");
        }
        if (members.existsByProjectIdAndUserId(projectId, added.getId())) {
            throw ApiException.conflict("already_member", "The user is already in the project");
        }
        members.save(new ProjectMember(projectId, added.getId(), role));
        return new MemberDto(added.getId(), added.getEmail(), added.getFullName(), role, added.isEnabled(), null);
    }

    public void setMemberRole(AuthUser user, UUID projectId, UUID userId, ProjectRole role) {
        access.requireOwner(user, projectId);
        ProjectRole newRole = memberRole(role);
        ProjectMember member = members.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> ApiException.notFound("Member"));
        member.setRole(newRole);
        if (newRole == ProjectRole.ATHLETE) {
            locks.releaseIfHeldBy(projectId, userId);
        }
    }

    public void removeMember(AuthUser user, UUID projectId, UUID userId) {
        access.requireOwner(user, projectId);
        mappings.deleteByProjectIdAndUserId(projectId, userId);
        members.findById(new ProjectMember.Key(projectId, userId)).ifPresent(members::delete);
        locks.releaseIfHeldBy(projectId, userId);
    }

    private static ProjectRole memberRole(ProjectRole role) {
        if (role != ProjectRole.EDITOR && role != ProjectRole.ATHLETE) {
            throw ApiException.badRequest("invalid_member_role", "Members are editors or athletes");
        }
        return role;
    }

    // ---------------------------------------------------------------- user <-> athlete mapping

    public void map(AuthUser user, UUID projectId, UUID userId, UUID athleteId) {
        Project project = access.requireEdit(user, projectId);
        if (!project.getOwnerId().equals(userId) && !members.existsByProjectIdAndUserId(projectId, userId)) {
            throw ApiException.badRequest("not_a_member", "The user is not assigned to this project");
        }
        athletes.findById(athleteId).filter(a -> a.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Athlete"));
        mappings.findByProjectIdAndAthleteId(projectId, athleteId)
                .filter(m -> !m.getUserId().equals(userId))
                .ifPresent(m -> {
                    String other = users.findById(m.getUserId()).map(User::getFullName).orElse("?");
                    throw ApiException.conflict("athlete_already_mapped",
                            "The athlete is already mapped to " + other);
                });
        mappings.findByProjectIdAndUserId(projectId, userId).ifPresentOrElse(
                m -> m.setAthleteId(athleteId),
                () -> mappings.save(new AthleteMapping(projectId, userId, athleteId)));
    }

    public void unmap(AuthUser user, UUID projectId, UUID userId) {
        access.requireEdit(user, projectId);
        mappings.deleteByProjectIdAndUserId(projectId, userId);
    }

    @Transactional(readOnly = true)
    public UUID myAthlete(AuthUser user, UUID projectId) {
        access.requireView(user, projectId);
        return mappings.findByProjectIdAndUserId(projectId, user.id()).map(AthleteMapping::getAthleteId).orElse(null);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
