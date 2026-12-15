package it.trekkete.choreion.project;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.content.Athlete;
import it.trekkete.choreion.content.AthleteRepository;
import it.trekkete.choreion.project.InvitationDtos.AcceptedDto;
import it.trekkete.choreion.project.InvitationDtos.CreateRequest;
import it.trekkete.choreion.project.InvitationDtos.CreatedDto;
import it.trekkete.choreion.project.InvitationDtos.InvitationDto;
import it.trekkete.choreion.project.InvitationDtos.PreviewDto;
import it.trekkete.choreion.project.InvitationDtos.PreviewState;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;

/**
 * Invitation links (#93, Q36, D91). An ATHLETE link is tied to one athlete of the project: whoever
 * accepts joins as athlete and is linked to them; creating a new one revokes the previous active
 * link of that athlete, and a link stops working once the athlete is linked to someone. An EDITOR
 * link (owner only) makes the person an editor. Links are single use, expire after the days set in
 * Configuration (14) and can be revoked. Only the hash of the code is stored.
 */
@Service
@Transactional
public class InvitationService {

    private final InvitationRepository invitations;
    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final AthleteMappingRepository mappings;
    private final AthleteRepository athletes;
    private final UserRepository users;
    private final ProjectAccess access;
    private final ProjectPlans plans;
    private final AppSettingsService settings;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public InvitationService(InvitationRepository invitations, ProjectRepository projects,
            ProjectMemberRepository members, AthleteMappingRepository mappings, AthleteRepository athletes,
            UserRepository users, ProjectAccess access, ProjectPlans plans, AppSettingsService settings,
            Clock clock) {
        this.invitations = invitations;
        this.projects = projects;
        this.members = members;
        this.mappings = mappings;
        this.athletes = athletes;
        this.users = users;
        this.access = access;
        this.plans = plans;
        this.settings = settings;
        this.clock = clock;
    }

    // ---------------------------------------------------------------- owner and editors

    @Transactional(readOnly = true)
    public List<InvitationDto> list(AuthUser user, UUID projectId) {
        access.requireEdit(user, projectId);
        Instant now = Instant.now(clock);
        Map<UUID, String> names = new HashMap<>();
        return invitations.findAllByProjectIdOrderByCreatedAtDesc(projectId).stream()
                .map(i -> toDto(i, now, names)).toList();
    }

    public CreatedDto create(AuthUser user, UUID projectId, CreateRequest request) {
        Project project = access.requireEdit(user, projectId);
        Instant now = Instant.now(clock);
        UUID athleteId = null;
        if (request.role() == ProjectRole.EDITOR) {
            if (access.roleOf(user, project) != ProjectRole.OWNER) {
                throw ApiException.forbidden();
            }
        } else if (request.role() == ProjectRole.ATHLETE) {
            if (request.athleteId() == null) {
                throw ApiException.badRequest("athlete_required", "An athlete link needs the athlete");
            }
            Athlete athlete = athletes.findById(request.athleteId())
                    .filter(a -> a.getProjectId().equals(projectId))
                    .orElseThrow(() -> ApiException.notFound("Athlete"));
            if (mappings.findByProjectIdAndAthleteId(projectId, athlete.getId()).isPresent()) {
                throw ApiException.conflict("athlete_already_mapped", "The athlete is already linked to someone");
            }
            athleteId = athlete.getId();
            // One link per athlete: a new one replaces the previous.
            for (Invitation old : invitations.findAllByProjectIdAndAthleteId(projectId, athleteId)) {
                if (old.statusAt(now) == Invitation.Status.ACTIVE) {
                    old.revoke(now);
                }
            }
        } else {
            throw ApiException.badRequest("invalid_member_role", "Links are for editors or athletes");
        }
        byte[] raw = new byte[24];
        random.nextBytes(raw);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Invitation invitation = invitations.save(new Invitation(projectId, sha256(code), request.role(), athleteId,
                user.id(), now, now.plus(Duration.ofDays(settings.inviteDays()))));
        return new CreatedDto(toDto(invitation, now, new HashMap<>()), settings.publicUrl() + "/invite/" + code);
    }

    public void revoke(AuthUser user, UUID projectId, UUID invitationId) {
        Project project = access.requireEdit(user, projectId);
        Invitation invitation = invitations.findById(invitationId)
                .filter(i -> i.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Invitation"));
        if (invitation.getRole() == ProjectRole.EDITOR && access.roleOf(user, project) != ProjectRole.OWNER) {
            throw ApiException.forbidden();
        }
        Instant now = Instant.now(clock);
        if (invitation.statusAt(now) == Invitation.Status.ACTIVE) {
            invitation.revoke(now);
        }
    }

    // ---------------------------------------------------------------- the invited person

    /** What a link is about, also without signing in. Unknown codes are 404. */
    @Transactional(readOnly = true)
    public PreviewDto preview(String code) {
        Invitation invitation = byCode(code);
        Project project = projects.findById(invitation.getProjectId())
                .orElseThrow(() -> ApiException.notFound("Invitation"));
        String athleteName = invitation.getAthleteId() == null ? null
                : athletes.findById(invitation.getAthleteId()).map(Athlete::getName).orElse(null);
        String owner = users.findById(project.getOwnerId()).map(User::getFullName).orElse("?");
        return new PreviewDto(state(invitation, project), project.getName(), owner, invitation.getRole(),
                athleteName, invitation.getExpiresAt());
    }

    public AcceptedDto accept(AuthUser user, String code) {
        Invitation invitation = byCode(code);
        Project project = projects.findById(invitation.getProjectId())
                .orElseThrow(() -> ApiException.notFound("Invitation"));
        PreviewState state = state(invitation, project);
        if (state != PreviewState.VALID) {
            throw new ApiException(HttpStatus.CONFLICT, "invitation_" + state.name().toLowerCase(),
                    "The invitation cannot be used: " + state);
        }
        if (project.getOwnerId().equals(user.id())) {
            throw ApiException.badRequest("already_owner", "The owner is already in the project");
        }
        UUID projectId = project.getId();
        members.findByProjectIdAndUserId(projectId, user.id()).ifPresentOrElse(member -> {
            // An editor link promotes; an athlete link never demotes an editor.
            if (invitation.getRole() == ProjectRole.EDITOR) {
                member.setRole(ProjectRole.EDITOR);
            }
        }, () -> members.save(new ProjectMember(projectId, user.id(), invitation.getRole())));
        if (invitation.getAthleteId() != null) {
            mappings.findByProjectIdAndUserId(projectId, user.id()).ifPresentOrElse(
                    m -> m.setAthleteId(invitation.getAthleteId()),
                    () -> mappings.save(new AthleteMapping(projectId, user.id(), invitation.getAthleteId())));
        }
        invitation.use(user.id(), Instant.now(clock));
        return new AcceptedDto(projectId);
    }

    // ---------------------------------------------------------------- helpers

    private PreviewState state(Invitation invitation, Project project) {
        Instant now = Instant.now(clock);
        switch (invitation.statusAt(now)) {
            case USED: return PreviewState.USED;
            case REVOKED: return PreviewState.REVOKED;
            case EXPIRED: return PreviewState.EXPIRED;
            default: break;
        }
        if (plans.blockReason(project) != null) {
            return PreviewState.UNAVAILABLE;
        }
        if (invitation.getAthleteId() != null
                && mappings.findByProjectIdAndAthleteId(project.getId(), invitation.getAthleteId()).isPresent()) {
            return PreviewState.ATHLETE_TAKEN;
        }
        return PreviewState.VALID;
    }

    private Invitation byCode(String code) {
        if (code == null || code.length() > 100) {
            throw ApiException.notFound("Invitation");
        }
        return invitations.findByCodeHash(sha256(code)).orElseThrow(() -> ApiException.notFound("Invitation"));
    }

    private InvitationDto toDto(Invitation i, Instant now, Map<UUID, String> names) {
        String athleteName = i.getAthleteId() == null ? null
                : athletes.findById(i.getAthleteId()).map(a -> a.getInitial() + " · " + a.getName()).orElse(null);
        return new InvitationDto(i.getId(), i.getRole(), i.getAthleteId(), athleteName, name(i.getCreatedBy(), names),
                i.getCreatedAt(), i.getExpiresAt(), i.statusAt(now), name(i.getUsedBy(), names), i.getUsedAt());
    }

    private String name(UUID userId, Map<UUID, String> cache) {
        return userId == null ? null
                : cache.computeIfAbsent(userId, id -> users.findById(id).map(User::getFullName).orElse("?"));
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
