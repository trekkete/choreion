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

import it.trekkete.choreion.project.InvitationDtos.AcceptedDto;
import it.trekkete.choreion.project.InvitationDtos.CreateRequest;
import it.trekkete.choreion.project.InvitationDtos.CreatedDto;
import it.trekkete.choreion.project.InvitationDtos.InvitationDto;
import it.trekkete.choreion.project.InvitationDtos.PreviewDto;
import it.trekkete.choreion.security.AuthUser;

/** Invitation links (#93): managed in the project, opened by the invited person. */
@RestController
public class InvitationController {

    private final InvitationService service;

    public InvitationController(InvitationService service) {
        this.service = service;
    }

    @GetMapping("/api/projects/{projectId}/invitations")
    public List<InvitationDto> list(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return service.list(user, projectId);
    }

    @PostMapping("/api/projects/{projectId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public CreatedDto create(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody CreateRequest request) {
        return service.create(user, projectId, request);
    }

    @DeleteMapping("/api/projects/{projectId}/invitations/{invitationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID invitationId) {
        service.revoke(user, projectId, invitationId);
    }

    /** Public: what the link is about, before signing in. */
    @GetMapping("/api/invitations/{code}")
    public PreviewDto preview(@PathVariable String code) {
        return service.preview(code);
    }

    @PostMapping("/api/invitations/{code}/accept")
    public AcceptedDto accept(@AuthenticationPrincipal AuthUser user, @PathVariable String code) {
        return service.accept(user, code);
    }
}
