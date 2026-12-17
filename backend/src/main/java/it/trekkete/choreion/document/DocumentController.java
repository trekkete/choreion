package it.trekkete.choreion.document;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.document.ProjectSnapshotRepository.SnapshotInfo;
import it.trekkete.choreion.project.EditLockService;
import it.trekkete.choreion.project.Project;
import it.trekkete.choreion.project.ProjectAccess;
import it.trekkete.choreion.project.ProjectPlans;
import it.trekkete.choreion.project.ProjectDtos.ProjectDto;
import it.trekkete.choreion.project.ProjectService;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.user.UserRepository;
import tools.jackson.databind.json.JsonMapper;

/** Full project document, .choreion import/export and named versions (snapshots). */
@RestController
@RequestMapping("/api/projects")
public class DocumentController {

    private final DocumentService documents;
    private final ProjectFileCodec codec;
    private final ProjectAccess access;
    private final EditLockService locks;
    private final ProjectService projects;
    private final ProjectSnapshotRepository snapshots;
    private final UserRepository users;
    private final JsonMapper json;
    private final Clock clock;
    private final ProjectPlans plans;

    public DocumentController(DocumentService documents, ProjectFileCodec codec, ProjectAccess access,
            ProjectPlans plans, EditLockService locks, ProjectService projects, ProjectSnapshotRepository snapshots,
            UserRepository users, JsonMapper json, Clock clock) {
        this.documents = documents;
        this.codec = codec;
        this.access = access;
        this.plans = plans;
        this.locks = locks;
        this.projects = projects;
        this.snapshots = snapshots;
        this.users = users;
        this.json = json;
        this.clock = clock;
    }

    /** Everything needed by the editor and by playback, in one call. */
    @GetMapping("/{projectId}/document")
    public ProjectDocument document(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        Project project = access.requireView(user, projectId);
        ProjectDocument full = documents.build(projectId);
        // Drafts (#108): only who can edit sees them; athletes get the pieces in progress empty.
        return access.roleOf(user, project).canEdit() ? full : DocumentService.forAthletes(full);
    }

    @GetMapping("/{projectId}/export")
    public ResponseEntity<byte[]> export(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        Project project = access.requireEdit(user, projectId);
        plans.requireFilesAllowed(project);
        // No drafts in files (#108).
        ProjectDocument published = documents.build(projectId).withoutDrafts();
        byte[] file = codec.write(published, documents.audioFiles(projectId, published));
        String filename = project.getName().replaceAll("[^\\p{L}\\p{N} ._-]", "_").trim() + ProjectFileCodec.EXTENSION;
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(ProjectFileCodec.MEDIA_TYPE))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .body(file);
    }

    /** Import a .choreion file as a new project of the user: needs room in the plan, not in the trial (#92). */
    @PostMapping("/import")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ProjectDto importAsNew(@AuthenticationPrincipal AuthUser user, @RequestParam("file") MultipartFile file) {
        plans.requireRoomForProject(user.id(), true);
        ProjectFileCodec.ProjectFile content = readFile(file);
        Project project = documents.createFrom(user.id(), content.document(), content.media());
        return projects.get(user, project.getId());
    }

    /** Replace the content of an existing project with a .choreion file (needs the edit lock). */
    @PostMapping("/{projectId}/import")
    @Transactional
    public ProjectDto importReplace(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @RequestParam("file") MultipartFile file) {
        plans.requireFilesAllowed(locks.requireLock(user, projectId));
        ProjectFileCodec.ProjectFile content = readFile(file);
        documents.replace(projectId, content.document(), content.media());
        return projects.get(user, projectId);
    }

    // ---------------------------------------------------------------- named versions

    @GetMapping("/{projectId}/snapshots")
    public List<SnapshotDto> listSnapshots(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        access.requireEdit(user, projectId);
        List<SnapshotInfo> infos = snapshots.findInfoByProjectId(projectId);
        Map<UUID, String> names = new java.util.HashMap<>();
        users.findAllById(infos.stream().map(SnapshotInfo::createdBy).filter(java.util.Objects::nonNull).toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        return infos.stream().map(i -> new SnapshotDto(i.id(), i.name(), i.createdAt(), names.get(i.createdBy())))
                .toList();
    }

    @PostMapping("/{projectId}/snapshots")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SnapshotDto createSnapshot(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody SnapshotRequest request) {
        access.requireEdit(user, projectId);
        ProjectSnapshot snapshot = snapshots.save(new ProjectSnapshot(projectId, request.name().trim(), user.id(),
                Instant.now(clock), json.writeValueAsString(documents.build(projectId).withoutDrafts())));
        return new SnapshotDto(snapshot.getId(), snapshot.getName(), snapshot.getCreatedAt(), user.fullName());
    }

    @PostMapping("/{projectId}/snapshots/{snapshotId}/restore")
    @Transactional
    public ProjectDto restoreSnapshot(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID snapshotId) {
        locks.requireLock(user, projectId);
        ProjectSnapshot snapshot = snapshot(projectId, snapshotId);
        documents.replace(projectId, json.readValue(snapshot.getDocument(), ProjectDocument.class));
        return projects.get(user, projectId);
    }

    @DeleteMapping("/{projectId}/snapshots/{snapshotId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteSnapshot(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID snapshotId) {
        access.requireEdit(user, projectId);
        snapshots.delete(snapshot(projectId, snapshotId));
    }

    private ProjectSnapshot snapshot(UUID projectId, UUID snapshotId) {
        return snapshots.findById(snapshotId).filter(s -> s.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Snapshot"));
    }

    private ProjectFileCodec.ProjectFile readFile(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            return codec.readFile(in);
        } catch (IOException e) {
            throw ApiException.badRequest("invalid_file", "Cannot read the uploaded file");
        }
    }

    public record SnapshotRequest(@NotBlank @Size(max = 200) String name) {
    }

    public record SnapshotDto(UUID id, String name, Instant createdAt, String createdBy) {
    }

}
