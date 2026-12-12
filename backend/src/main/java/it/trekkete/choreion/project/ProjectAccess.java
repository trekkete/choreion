package it.trekkete.choreion.project;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.user.Role;

/**
 * Central place for per-project authorization. Every project-scoped operation must go through
 * {@link #requireView} or {@link #requireEdit}.
 */
@Service
@Transactional(readOnly = true)
public class ProjectAccess {

    public enum Level { VIEW, EDIT }

    private final ProjectRepository projects;
    private final ProjectMemberRepository members;

    public ProjectAccess(ProjectRepository projects, ProjectMemberRepository members) {
        this.projects = projects;
        this.members = members;
    }

    /** Admin, or any member of the project. Non-members get 404 so project ids are not disclosed. */
    public Project requireView(AuthUser user, UUID projectId) {
        Project project = projects.findById(projectId).orElseThrow(() -> ApiException.notFound("Project"));
        if (levelOf(user, projectId) == null) {
            throw ApiException.notFound("Project");
        }
        return project;
    }

    /** Admin, or an editor assigned to the project. */
    public Project requireEdit(AuthUser user, UUID projectId) {
        Project project = requireView(user, projectId);
        if (levelOf(user, projectId) != Level.EDIT) {
            throw ApiException.forbidden();
        }
        return project;
    }

    /** Access level of the user on the project, or null if none. */
    public Level levelOf(AuthUser user, UUID projectId) {
        if (user.isAdmin()) {
            return Level.EDIT;
        }
        if (!members.existsByProjectIdAndUserId(projectId, user.id())) {
            return null;
        }
        return user.role() == Role.EDITOR ? Level.EDIT : Level.VIEW;
    }
}
