package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.security.AuthUser;

/**
 * Central place for per-project authorization (#91). Every project-scoped operation must go through
 * {@link #requireView}, {@link #requireEdit} or {@link #requireOwner}. The role in the project
 * decides: owner and editors edit, athletes watch; a platform admin has no access to projects of
 * others unless the owner approved a request (D89).
 */
@Service
@Transactional(readOnly = true)
public class ProjectAccess {

    public enum Level { VIEW, EDIT }

    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final ProjectAccessRequestRepository requests;
    private final ProjectPlans plans;
    private final Clock clock;

    public ProjectAccess(ProjectRepository projects, ProjectMemberRepository members,
            ProjectAccessRequestRepository requests, ProjectPlans plans, Clock clock) {
        this.projects = projects;
        this.members = members;
        this.requests = requests;
        this.plans = plans;
        this.clock = clock;
    }

    /**
     * Anyone with a role in the project; a blocked project (#92) only its owner and an admin with
     * access. Others get 404 so project ids are not disclosed.
     */
    public Project requireView(AuthUser user, UUID projectId) {
        Project project = projects.findById(projectId).orElseThrow(ProjectAccess::unavailable);
        if (!canSee(roleOf(user, project), plans.blockReason(project))) {
            throw unavailable();
        }
        return project;
    }

    /**
     * The project does not exist or the user may not see it (any more): one answer for both, so
     * that ids are not disclosed. Its own code lets the app say "you no longer have access" and leave
     * the project page instead of a generic "not found".
     */
    public static ApiException unavailable() {
        return new ApiException(HttpStatus.NOT_FOUND, "project_unavailable", "Project not found");
    }

    /** Owner, editors and admins with an approved access, while the project is not blocked. */
    public Project requireEdit(AuthUser user, UUID projectId) {
        Project project = requireView(user, projectId);
        if (!roleOf(user, project).canEdit()) {
            throw ApiException.forbidden();
        }
        if (plans.blockReason(project) != null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "project_blocked",
                    "The project is blocked by the owner's license");
        }
        return project;
    }

    /** Whether a role sees a project in the given block state. */
    public static boolean canSee(ProjectRole role, BlockReason blocked) {
        return role != null && (blocked == null || role == ProjectRole.OWNER || role == ProjectRole.ADMIN);
    }

    /** Only the owner. */
    public Project requireOwner(AuthUser user, UUID projectId) {
        Project project = requireView(user, projectId);
        if (roleOf(user, project) != ProjectRole.OWNER) {
            throw ApiException.forbidden();
        }
        return project;
    }

    /** Role of the user in the project, or null if none. */
    public ProjectRole roleOf(AuthUser user, Project project) {
        if (project.getOwnerId().equals(user.id())) {
            return ProjectRole.OWNER;
        }
        ProjectRole member = members.findByProjectIdAndUserId(project.getId(), user.id())
                .map(ProjectMember::getRole).orElse(null);
        if (member != null) {
            return member;
        }
        if (user.isAdmin() && requests.findActive(project.getId(), user.id(), Instant.now(clock)).isPresent()) {
            return ProjectRole.ADMIN;
        }
        return null;
    }

    /** Access level of the user on the project, or null if none. */
    public Level levelOf(AuthUser user, Project project) {
        ProjectRole role = roleOf(user, project);
        BlockReason blocked = plans.blockReason(project);
        if (!canSee(role, blocked)) {
            return null;
        }
        return role.canEdit() && blocked == null ? Level.EDIT : Level.VIEW;
    }
}
