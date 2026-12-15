package it.trekkete.choreion.project;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import it.trekkete.choreion.project.ProjectDtos.AccessOverviewDto;
import it.trekkete.choreion.project.ProjectDtos.AccessRequestBody;
import it.trekkete.choreion.project.ProjectDtos.AccessRequestDto;
import it.trekkete.choreion.project.ProjectDtos.AdminProjectDto;
import it.trekkete.choreion.security.AuthUser;

/** Admin access to projects of others (D89): the admin side and the owner side. */
@RestController
public class AdminAccessController {

    private final AdminAccessService service;
    private final ProjectAccess access;

    public AdminAccessController(AdminAccessService service, ProjectAccess access) {
        this.service = service;
        this.access = access;
    }

    // admin side

    @GetMapping("/api/admin/projects")
    public List<AdminProjectDto> projects(@AuthenticationPrincipal AuthUser user) {
        return service.listForAdmin(user);
    }

    @PostMapping("/api/admin/projects/{projectId}/access-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public AccessRequestDto request(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody AccessRequestBody body) {
        return service.request(user, projectId, body.reason());
    }

    @DeleteMapping("/api/admin/access-requests/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@AuthenticationPrincipal AuthUser user, @PathVariable UUID requestId) {
        service.withdraw(user, requestId);
    }

    // owner side

    @GetMapping("/api/projects/{projectId}/access-requests")
    public AccessOverviewDto overview(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return service.overview(access.requireOwner(user, projectId));
    }

    @PostMapping("/api/projects/{projectId}/access-requests/{requestId}/approve")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void approve(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID requestId) {
        service.decide(user, access.requireOwner(user, projectId), requestId, true);
    }

    @PostMapping("/api/projects/{projectId}/access-requests/{requestId}/deny")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deny(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID requestId) {
        service.decide(user, access.requireOwner(user, projectId), requestId, false);
    }

    @DeleteMapping("/api/projects/{projectId}/access-requests/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID requestId) {
        service.revoke(user, access.requireOwner(user, projectId), requestId);
    }
}
