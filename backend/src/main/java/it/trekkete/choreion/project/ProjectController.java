package it.trekkete.choreion.project;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import it.trekkete.choreion.project.EditLockService.LockStatus;
import it.trekkete.choreion.project.ProjectDtos.AddMemberRequest;
import it.trekkete.choreion.project.ProjectDtos.MappingRequest;
import it.trekkete.choreion.project.ProjectDtos.ParkedRequest;
import it.trekkete.choreion.project.ProjectDtos.PlanDto;
import it.trekkete.choreion.project.ProjectDtos.MemberRoleRequest;
import it.trekkete.choreion.project.ProjectDtos.MemberDto;
import it.trekkete.choreion.project.ProjectDtos.MyAthleteDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectDto;
import it.trekkete.choreion.project.ProjectDtos.ProjectRequest;
import it.trekkete.choreion.project.ProjectDtos.SettingsRequest;
import it.trekkete.choreion.security.AuthUser;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projects;
    private final EditLockService locks;

    public ProjectController(ProjectService projects, EditLockService locks) {
        this.projects = projects;
        this.locks = locks;
    }

    @GetMapping
    public List<ProjectDto> list(@AuthenticationPrincipal AuthUser user) {
        return projects.list(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectDto create(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody ProjectRequest request) {
        return projects.create(user, request);
    }

    @GetMapping("/{projectId}")
    public ProjectDto get(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return projects.get(user, projectId);
    }

    @PutMapping("/{projectId}")
    public ProjectDto update(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody ProjectRequest request) {
        return projects.update(user, projectId, request);
    }

    @PutMapping("/{projectId}/settings")
    public ProjectDto updateSettings(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody SettingsRequest request) {
        return projects.updateSettings(user, projectId, request.settings());
    }

    /** The owner sets a project aside (or back) to stay within the plan (#92, D88). */
    @PutMapping("/{projectId}/parked")
    public ProjectDto setParked(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @RequestBody ParkedRequest request) {
        return projects.setParked(user, projectId, request.parked());
    }

    /** The plan of the signed-in user: license, projects used, what they may do (#92). */
    @GetMapping("/plan")
    public PlanDto plan(@AuthenticationPrincipal AuthUser user) {
        return projects.plan(user);
    }

    /** Starts the free trial (#94): once per account. */
    @PostMapping("/plan/trial")
    public PlanDto startTrial(@AuthenticationPrincipal AuthUser user) {
        return projects.startTrial(user);
    }

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        projects.delete(user, projectId);
    }

    // members

    @GetMapping("/{projectId}/members")
    public List<MemberDto> members(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return projects.listMembers(user, projectId);
    }

    /** The owner adds an existing account as editor or athlete. */
    @PostMapping("/{projectId}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public MemberDto addMember(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody AddMemberRequest request) {
        return projects.addMember(user, projectId, request);
    }

    @PutMapping("/{projectId}/members/{userId}/role")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setMemberRole(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID userId, @Valid @RequestBody MemberRoleRequest request) {
        projects.setMemberRole(user, projectId, userId, request.role());
    }

    @DeleteMapping("/{projectId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID userId) {
        projects.removeMember(user, projectId, userId);
    }

    // mappings

    @PutMapping("/{projectId}/members/{userId}/athlete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void map(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID userId, @Valid @RequestBody MappingRequest request) {
        projects.map(user, projectId, userId, request.athleteId());
    }

    @DeleteMapping("/{projectId}/members/{userId}/athlete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unmap(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID userId) {
        projects.unmap(user, projectId, userId);
    }

    @GetMapping("/{projectId}/my-athlete")
    public MyAthleteDto myAthlete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return new MyAthleteDto(projects.myAthlete(user, projectId));
    }

    // edit lock

    @GetMapping("/{projectId}/lock")
    public LockStatus lockStatus(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return locks.status(user, projectId);
    }

    /** Acquire the lock (entering editor mode) or refresh it (heartbeat). */
    @PostMapping("/{projectId}/lock")
    public LockStatus acquireLock(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return locks.acquire(user, projectId);
    }

    /** Release the lock (leaving editor mode). The owner may pass force=true to release someone else's. */
    @DeleteMapping("/{projectId}/lock")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void releaseLock(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @RequestParam(defaultValue = "false") boolean force) {
        locks.release(user, projectId, force);
    }
}
