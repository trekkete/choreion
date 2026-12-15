package it.trekkete.choreion.content;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

import org.springframework.http.CacheControl;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.project.EditLockService;
import it.trekkete.choreion.project.ProjectAccess;
import it.trekkete.choreion.project.ProjectTouch;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.settings.AppSettingsService;

/** Audio of a piece (D73): read with view access, change with the edit lock. */
@RestController
@RequestMapping("/api/projects/{projectId}/pieces/{pieceId}/audio")
public class AudioController {

    private final PieceRepository pieces;
    private final PieceAudioRepository audios;
    private final ProjectAccess access;
    private final EditLockService locks;
    private final ProjectTouch touch;
    private final AppSettingsService settings;
    private final Clock clock;

    public AudioController(PieceRepository pieces, PieceAudioRepository audios, ProjectAccess access,
            EditLockService locks, ProjectTouch touch, AppSettingsService settings, Clock clock) {
        this.settings = settings;
        this.pieces = pieces;
        this.audios = audios;
        this.access = access;
        this.locks = locks;
        this.touch = touch;
        this.clock = clock;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> get(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID pieceId) {
        access.requireView(user, projectId);
        piece(projectId, pieceId);
        PieceAudio audio = audios.findById(pieceId).orElseThrow(() -> ApiException.notFound("Audio"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(audio.getMime()))
                .cacheControl(CacheControl.noCache().cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(audio.getFileName(), StandardCharsets.UTF_8).build().toString())
                .body(audio.getContent());
    }

    @PutMapping
    @Transactional
    public PieceAudio.Info upload(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID pieceId, @RequestParam("file") MultipartFile file) throws IOException {
        locks.requireLock(user, projectId);
        piece(projectId, pieceId);
        AudioFiles.checkSize(file.getSize(), settings.audioMaxMb());
        String name = file.getOriginalFilename() == null ? "audio" : file.getOriginalFilename();
        String mime = AudioFiles.mimeOf(name);
        audios.findById(pieceId).ifPresent(existing -> {
            audios.delete(existing);
            audios.flush();
        });
        PieceAudio saved = audios.save(new PieceAudio(pieceId, name, mime, file.getBytes(), Instant.now(clock)));
        touch.touch(projectId);
        return new PieceAudio.Info(saved.getPieceId(), saved.getFileName(), saved.getMime(), saved.getSizeBytes());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId, @PathVariable UUID pieceId) {
        locks.requireLock(user, projectId);
        piece(projectId, pieceId);
        audios.findById(pieceId).ifPresent(audios::delete);
        touch.touch(projectId);
    }

    private Piece piece(UUID projectId, UUID pieceId) {
        return pieces.findById(pieceId).filter(p -> p.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Piece"));
    }
}
