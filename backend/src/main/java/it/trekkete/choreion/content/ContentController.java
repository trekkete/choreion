package it.trekkete.choreion.content;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import it.trekkete.choreion.content.ContentDtos.AthleteDto;
import it.trekkete.choreion.content.ContentDtos.AthleteRequest;
import it.trekkete.choreion.content.ContentDtos.ChoreographyDto;
import it.trekkete.choreion.content.ContentDtos.ChoreographyRequest;
import it.trekkete.choreion.content.ContentDtos.DraftRequest;
import it.trekkete.choreion.content.ContentDtos.MovementDto;
import it.trekkete.choreion.content.ContentDtos.MovementEntry;
import it.trekkete.choreion.content.ContentDtos.MovementRequest;
import it.trekkete.choreion.content.ContentDtos.MovementsRequest;
import it.trekkete.choreion.content.ContentDtos.PieceDto;
import it.trekkete.choreion.content.ContentDtos.PieceRequest;
import it.trekkete.choreion.content.ContentDtos.ReorderRequest;
import it.trekkete.choreion.security.AuthUser;

@RestController
@RequestMapping("/api/projects/{projectId}")
public class ContentController {

    private final ContentService content;

    public ContentController(ContentService content) {
        this.content = content;
    }

    // athletes

    @GetMapping("/athletes")
    public List<AthleteDto> athletes(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return content.listAthletes(user, projectId);
    }

    @PostMapping("/athletes")
    @ResponseStatus(HttpStatus.CREATED)
    public AthleteDto createAthlete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody AthleteRequest request) {
        return content.createAthlete(user, projectId, request);
    }

    @PutMapping("/athletes/{athleteId}")
    public AthleteDto updateAthlete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID athleteId, @Valid @RequestBody AthleteRequest request) {
        return content.updateAthlete(user, projectId, athleteId, request);
    }

    @DeleteMapping("/athletes/{athleteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAthlete(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID athleteId) {
        content.deleteAthlete(user, projectId, athleteId);
    }

    // pieces

    @GetMapping("/pieces")
    public List<PieceDto> pieces(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId) {
        return content.listPieces(user, projectId);
    }

    @PostMapping("/pieces")
    @ResponseStatus(HttpStatus.CREATED)
    public PieceDto createPiece(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody PieceRequest request) {
        return content.createPiece(user, projectId, request);
    }

    @PutMapping("/pieces/order")
    public List<PieceDto> reorderPieces(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @Valid @RequestBody ReorderRequest request) {
        return content.reorderPieces(user, projectId, request.ids());
    }

    @PutMapping("/pieces/{pieceId}")
    public PieceDto updatePiece(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID pieceId, @Valid @RequestBody PieceRequest request) {
        return content.updatePiece(user, projectId, pieceId, request);
    }

    @PutMapping("/pieces/{pieceId}/draft")
    public PieceDto setPieceDraft(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID pieceId, @RequestBody DraftRequest request) {
        return content.setPieceDraft(user, projectId, pieceId, request.draft());
    }

    @DeleteMapping("/pieces/{pieceId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePiece(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID pieceId) {
        content.deletePiece(user, projectId, pieceId);
    }

    // choreographies

    @GetMapping("/pieces/{pieceId}/choreographies")
    public List<ChoreographyDto> choreographies(@AuthenticationPrincipal AuthUser user,
            @PathVariable UUID projectId, @PathVariable UUID pieceId) {
        return content.listChoreographies(user, projectId, pieceId);
    }

    @PostMapping("/pieces/{pieceId}/choreographies")
    @ResponseStatus(HttpStatus.CREATED)
    public ChoreographyDto createChoreography(@AuthenticationPrincipal AuthUser user,
            @PathVariable UUID projectId, @PathVariable UUID pieceId,
            @Valid @RequestBody ChoreographyRequest request) {
        return content.createChoreography(user, projectId, pieceId, request);
    }

    @PutMapping("/choreographies/{choreographyId}")
    public ChoreographyDto updateChoreography(@AuthenticationPrincipal AuthUser user,
            @PathVariable UUID projectId, @PathVariable UUID choreographyId,
            @Valid @RequestBody ChoreographyRequest request) {
        return content.updateChoreography(user, projectId, choreographyId, request);
    }

    @PutMapping("/choreographies/{choreographyId}/draft")
    public ChoreographyDto setChoreographyDraft(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId, @RequestBody DraftRequest request) {
        return content.setChoreographyDraft(user, projectId, choreographyId, request.draft());
    }

    @DeleteMapping("/choreographies/{choreographyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteChoreography(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId) {
        content.deleteChoreography(user, projectId, choreographyId);
    }

    // movements

    @GetMapping("/choreographies/{choreographyId}/movements")
    public List<MovementDto> movements(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId) {
        return content.listMovements(user, projectId, choreographyId);
    }

    @PutMapping("/choreographies/{choreographyId}/movements")
    public List<MovementDto> putMovements(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId, @Valid @RequestBody MovementsRequest request) {
        return content.putMovements(user, projectId, choreographyId, request.movements());
    }

    @PutMapping("/choreographies/{choreographyId}/movements/{athleteId}")
    public MovementDto putMovement(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId, @PathVariable UUID athleteId,
            @Valid @RequestBody MovementRequest request) {
        return content.putMovements(user, projectId, choreographyId,
                List.of(new MovementEntry(athleteId, request.positions()))).getFirst();
    }

    @DeleteMapping("/choreographies/{choreographyId}/movements/{athleteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMovement(@AuthenticationPrincipal AuthUser user, @PathVariable UUID projectId,
            @PathVariable UUID choreographyId, @PathVariable UUID athleteId) {
        content.deleteMovement(user, projectId, choreographyId, athleteId);
    }
}
