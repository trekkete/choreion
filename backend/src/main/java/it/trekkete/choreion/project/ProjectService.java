package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.content.AthleteRepository;
import it.trekkete.choreion.project.ProjectDtos.MemberDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectRequest;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;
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
    private final EditLockService locks;
    private final JsonMapper json;
    private final Clock clock;

    public ProjectService(ProjectRepository projects, ProjectMemberRepository members,
            AthleteMappingRepository mappings, AthleteRepository athletes, UserRepository users,
            ProjectAccess access, EditLockService locks, JsonMapper json, Clock clock) {
        this.projects = projects;
        this.members = members;
        this.mappings = mappings;
        this.athletes = athletes;
        this.users = users;
        this.access = access;
        this.locks = locks;
        this.json = json;
        this.clock = clock;
    }

    // ---------------------------------------------------------------- projects

    @Transactional(readOnly = true)
    public List<ProjectDto> list(AuthUser user) {
        List<Project> visible = user.isAdmin() ? projects.findAllByOrderByNameAsc()
                : projects.findAllForMember(user.id());
        return visible.stream().map(p -> toDto(p, user)).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDto get(AuthUser user, UUID projectId) {
        return toDto(access.requireView(user, projectId), user);
    }

    public ProjectDto create(AuthUser user, ProjectRequest request) {
        requireAdmin(user);
        Project project = new Project(UUID.randomUUID(), request.name().trim(), blankToNull(request.description()),
                writeSettings(ProjectSettings.defaults()), Instant.now(clock));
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
        requireAdmin(user);
        projects.delete(access.requireView(user, projectId));
    }

    public ProjectSettings readSettings(Project project) {
        return json.readValue(project.getSettings(), ProjectSettings.class).normalized();
    }

    public String writeSettings(ProjectSettings settings) {
        return json.writeValueAsString(settings);
    }

    private ProjectDto toDto(Project p, AuthUser user) {
        return new ProjectDto(p.getId(), p.getName(), p.getDescription(), readSettings(p), p.getCreatedAt(),
                p.getUpdatedAt(), access.levelOf(user, p.getId()));
    }

    // ---------------------------------------------------------------- members (admin)

    @Transactional(readOnly = true)
    public List<MemberDto> listMembers(AuthUser user, UUID projectId) {
        access.requireEdit(user, projectId);
        Map<UUID, UUID> athleteByUser = new HashMap<>();
        mappings.findAllByProjectId(projectId).forEach(m -> athleteByUser.put(m.getUserId(), m.getAthleteId()));
        List<UUID> userIds = members.findAllByProjectId(projectId).stream().map(ProjectMember::getUserId).toList();
        return users.findAllById(userIds).stream()
                .sorted((a, b) -> a.getFullName().compareToIgnoreCase(b.getFullName()))
                .map(u -> new MemberDto(u.getId(), u.getEmail(), u.getFullName(), u.getRole(), u.isEnabled(),
                        athleteByUser.get(u.getId())))
                .toList();
    }

    public void addMember(AuthUser user, UUID projectId, UUID userId) {
        requireAdmin(user);
        access.requireView(user, projectId);
        users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
        if (!members.existsByProjectIdAndUserId(projectId, userId)) {
            members.save(new ProjectMember(projectId, userId));
        }
    }

    public void removeMember(AuthUser user, UUID projectId, UUID userId) {
        requireAdmin(user);
        access.requireView(user, projectId);
        mappings.deleteByProjectIdAndUserId(projectId, userId);
        members.findById(new ProjectMember.Key(projectId, userId)).ifPresent(members::delete);
    }

    // ---------------------------------------------------------------- user <-> athlete mapping

    public void map(AuthUser user, UUID projectId, UUID userId, UUID athleteId) {
        access.requireEdit(user, projectId);
        if (!members.existsByProjectIdAndUserId(projectId, userId)) {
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

    private static void requireAdmin(AuthUser user) {
        if (!user.isAdmin()) {
            throw ApiException.forbidden();
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
