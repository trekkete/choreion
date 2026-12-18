package it.trekkete.choreion.content;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.content.ContentDtos.AthleteDto;
import it.trekkete.choreion.content.ContentDtos.AthleteRequest;
import it.trekkete.choreion.content.ContentDtos.ChoreographyDto;
import it.trekkete.choreion.content.ContentDtos.ChoreographyRequest;
import it.trekkete.choreion.content.ContentDtos.MovementDto;
import it.trekkete.choreion.content.ContentDtos.MovementEntry;
import it.trekkete.choreion.content.ContentDtos.PieceDto;
import it.trekkete.choreion.content.ContentDtos.PieceRequest;
import it.trekkete.choreion.project.EditLockService;
import it.trekkete.choreion.project.ProjectAccess;
import it.trekkete.choreion.project.ProjectTouch;
import it.trekkete.choreion.security.AuthUser;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Athletes, pieces, choreographies and movements. Reads need view access; every write needs the
 * edit lock (D24).
 */
@Service
@Transactional
public class ContentService {

    private static final TypeReference<List<Position>> POSITIONS = new TypeReference<>() {
    };

    private final AthleteRepository athletes;
    private final PieceRepository pieces;
    private final ChoreographyRepository choreographies;
    private final MovementRepository movements;
    private final ProjectAccess access;
    private final EditLockService locks;
    private final ProjectTouch touch;
    private final PieceAudioRepository audios;
    private final JsonMapper json;
    private final java.time.Clock clock;

    public ContentService(AthleteRepository athletes, PieceRepository pieces,
            ChoreographyRepository choreographies, MovementRepository movements, ProjectAccess access,
            EditLockService locks, ProjectTouch touch, JsonMapper json, PieceAudioRepository audios,
            java.time.Clock clock) {
        this.clock = clock;
        this.athletes = athletes;
        this.pieces = pieces;
        this.choreographies = choreographies;
        this.movements = movements;
        this.access = access;
        this.locks = locks;
        this.touch = touch;
        this.audios = audios;
        this.json = json;
    }

    // ---------------------------------------------------------------- athletes

    @Transactional(readOnly = true)
    public List<AthleteDto> listAthletes(AuthUser user, UUID projectId) {
        access.requireView(user, projectId);
        return athletes.findAllByProjectIdOrderByCategoryAscSortOrderAscNameAsc(projectId).stream()
                .map(AthleteDto::of).toList();
    }

    public AthleteDto createAthlete(AuthUser user, UUID projectId, AthleteRequest request) {
        locks.requireLock(user, projectId);
        Athlete athlete = new Athlete(UUID.randomUUID(), projectId);
        int sortOrder = request.sortOrder() != null ? request.sortOrder() : athletes.maxSortOrder(projectId) + 1;
        applyAthlete(athlete, request, sortOrder);
        touch.touch(projectId);
        return AthleteDto.of(athletes.save(athlete));
    }

    public AthleteDto updateAthlete(AuthUser user, UUID projectId, UUID athleteId, AthleteRequest request) {
        locks.requireLock(user, projectId);
        Athlete athlete = athlete(projectId, athleteId);
        if (athlete.getCategory() != request.category() && movementsExistFor(projectId, athleteId)) {
            throw ApiException.conflict("athlete_has_movements",
                    "The category of an athlete with movements cannot be changed");
        }
        applyAthlete(athlete, request, request.sortOrder() != null ? request.sortOrder() : athlete.getSortOrder());
        touch.touch(projectId);
        return AthleteDto.of(athlete);
    }

    public void deleteAthlete(AuthUser user, UUID projectId, UUID athleteId) {
        locks.requireLock(user, projectId);
        athletes.delete(athlete(projectId, athleteId));
        touch.touch(projectId);
    }

    private void applyAthlete(Athlete athlete, AthleteRequest request, int sortOrder) {
        String initial = request.initial().trim();
        if (initial.isEmpty() || initial.length() > 2) {
            throw ApiException.badRequest("invalid_initial", "The initial must be 1 or 2 characters");
        }
        if (athletes.existsByProjectIdAndCategoryAndInitialAndIdNot(athlete.getProjectId(), request.category(),
                initial, athlete.getId())) {
            throw ApiException.conflict("initial_taken",
                    "Another athlete of the same category already uses initial " + initial);
        }
        athlete.setName(request.name().trim());
        athlete.setInitial(initial);
        athlete.setCategory(request.category());
        athlete.setSortOrder(sortOrder);
    }

    private boolean movementsExistFor(UUID projectId, UUID athleteId) {
        List<UUID> pieceIds = pieces.findAllByProjectIdOrderBySortOrderAsc(projectId).stream()
                .map(Piece::getId).toList();
        List<UUID> choreoIds = choreographies.findAllByPieceIdIn(pieceIds).stream()
                .map(Choreography::getId).toList();
        return !choreoIds.isEmpty() && movements.existsByChoreographyIdInAndAthleteId(choreoIds, athleteId);
    }

    // ---------------------------------------------------------------- pieces

    @Transactional(readOnly = true)
    public List<PieceDto> listPieces(AuthUser user, UUID projectId) {
        access.requireView(user, projectId);
        // Athletes see the pieces (in progress included: their name is not a secret), not the drafts' content.
        List<Piece> list = pieces.findAllByProjectIdOrderBySortOrderAsc(projectId);
        Map<UUID, PieceAudio.Info> audio = new HashMap<>();
        audios.findInfoByPieceIdIn(list.stream().map(Piece::getId).toList()).forEach(a -> audio.put(a.pieceId(), a));
        return list.stream().map(p -> PieceDto.of(p, audio.get(p.getId()))).toList();
    }

    public PieceDto createPiece(AuthUser user, UUID projectId, PieceRequest request) {
        locks.requireLock(user, projectId);
        Piece piece = new Piece(UUID.randomUUID(), projectId);
        piece.setSortOrder(pieces.maxSortOrder(projectId) + 1);
        applyPiece(piece, request);
        piece.setDraft(Boolean.TRUE.equals(request.draft()), Instant.now(clock));
        touch.touch(projectId);
        return PieceDto.of(pieces.save(piece), null);
    }

    /** Draft or publish a piece (#108). */
    public PieceDto setPieceDraft(AuthUser user, UUID projectId, UUID pieceId, boolean draft) {
        locks.requireLock(user, projectId);
        Piece piece = piece(projectId, pieceId);
        piece.setDraft(draft, Instant.now(clock));
        touch.touch(projectId);
        return PieceDto.of(piece, audioInfo(piece.getId()));
    }

    /** Draft or publish a choreography (#108). */
    public ChoreographyDto setChoreographyDraft(AuthUser user, UUID projectId, UUID choreographyId, boolean draft) {
        locks.requireLock(user, projectId);
        Choreography choreography = choreography(projectId, choreographyId);
        choreography.setDraft(draft, Instant.now(clock));
        touch.touch(projectId);
        return dtoOf(choreography);
    }

    public PieceDto updatePiece(AuthUser user, UUID projectId, UUID pieceId, PieceRequest request) {
        locks.requireLock(user, projectId);
        Piece piece = piece(projectId, pieceId);
        applyPiece(piece, request);
        touch.touch(projectId);
        return PieceDto.of(piece, audioInfo(piece.getId()));
    }

    public void deletePiece(AuthUser user, UUID projectId, UUID pieceId) {
        locks.requireLock(user, projectId);
        pieces.delete(piece(projectId, pieceId));
        touch.touch(projectId);
    }

    public List<PieceDto> reorderPieces(AuthUser user, UUID projectId, List<UUID> ids) {
        locks.requireLock(user, projectId);
        List<Piece> all = pieces.findAllByProjectIdOrderBySortOrderAsc(projectId);
        Map<UUID, Piece> byId = new HashMap<>();
        all.forEach(p -> byId.put(p.getId(), p));
        if (ids.size() != all.size() || !byId.keySet().equals(new HashSet<>(ids))) {
            throw ApiException.badRequest("invalid_order", "The order must list every piece exactly once");
        }
        for (int i = 0; i < ids.size(); i++) {
            byId.get(ids.get(i)).setSortOrder(i + 1);
        }
        touch.touch(projectId);
        return ids.stream().map(byId::get).map(p -> PieceDto.of(p, audioInfo(p.getId()))).toList();
    }

    private void applyPiece(Piece piece, PieceRequest request) {
        piece.setName(request.name().trim());
        piece.setSection(request.section());
        piece.setBpm(request.bpm());
        piece.setLengthSteps(request.lengthSteps());
        List<TempoChange> changes = request.tempoChanges() == null ? List.of() : request.tempoChanges();
        TempoMap.validate(changes);
        piece.setTempoChanges(changes);
        piece.setMeritClassOverride(request.meritClassOverride());
        piece.setFlagBearersInvolved(request.flagBearersInvolved());
        if (request.audioOffsetMs() != null) {
            piece.setAudioOffsetMs(request.audioOffsetMs());
        }
    }

    private PieceAudio.Info audioInfo(UUID pieceId) {
        return audios.findInfoByPieceIdIn(List.of(pieceId)).stream().findFirst().orElse(null);
    }

    // ---------------------------------------------------------------- choreographies

    @Transactional(readOnly = true)
    public List<ChoreographyDto> listChoreographies(AuthUser user, UUID projectId, UUID pieceId) {
        access.requireView(user, projectId);
        Piece piece = piece(projectId, pieceId);
        List<Choreography> list = choreographies.findAllByPieceIdOrderByStartStepAscNameAsc(pieceId);
        if (!seesDrafts(user, projectId) && (piece.isDraft() || list.stream().anyMatch(Choreography::isDraft))) {
            return List.of(); // in progress (#108)
        }
        return numbered(list);
    }

    /** Owner, editors and admins with access see drafts; athletes do not (#108). */
    private boolean seesDrafts(AuthUser user, UUID projectId) {
        return access.roleOf(user, access.requireView(user, projectId)).canEdit();
    }

    public ChoreographyDto createChoreography(AuthUser user, UUID projectId, UUID pieceId,
            ChoreographyRequest request) {
        locks.requireLock(user, projectId);
        Piece piece = piece(projectId, pieceId);
        Choreography choreography = new Choreography(UUID.randomUUID(), pieceId);
        choreography.applyDefaultPaces(piece.getSection());
        applyChoreography(choreography, request);
        choreography.setDraft(Boolean.TRUE.equals(request.draft()), Instant.now(clock));
        choreographies.save(choreography);
        touch.touch(projectId);
        return dtoOf(choreography);
    }

    /**
     * Updates a choreography. When its length or a pace changes, existing movements are resampled
     * to the new number of steps (keeping start and end points); timeline overlaps are re-checked.
     */
    public ChoreographyDto updateChoreography(AuthUser user, UUID projectId, UUID choreographyId,
            ChoreographyRequest request) {
        locks.requireLock(user, projectId);
        Choreography choreography = choreography(projectId, choreographyId);
        Map<AthleteCategory, Integer> before = positionCounts(choreography);
        applyChoreography(choreography, request);
        Map<AthleteCategory, Integer> after = positionCounts(choreography);
        List<Movement> existing = movements.findAllByChoreographyId(choreographyId);
        if (!existing.isEmpty()) {
            Map<UUID, Athlete> athleteById = athletesById(projectId);
            List<Choreography> siblings = siblingsOf(choreography);
            for (Movement movement : existing) {
                Athlete athlete = athleteById.get(movement.getAthleteId());
                checkNoOverlap(athlete, choreography, siblings);
                if (!Objects.equals(before.get(athlete.getCategory()), after.get(athlete.getCategory()))) {
                    movement.setPositions(write(PathResampler.resample(read(movement.getPositions()),
                            after.get(athlete.getCategory()))));
                }
            }
        }
        touch.touch(projectId);
        return dtoOf(choreography);
    }

    public void deleteChoreography(AuthUser user, UUID projectId, UUID choreographyId) {
        locks.requireLock(user, projectId);
        choreographies.delete(choreography(projectId, choreographyId));
        touch.touch(projectId);
    }

    private void applyChoreography(Choreography choreography, ChoreographyRequest request) {
        choreography.setName(request.name().trim());
        choreography.setStartStep(request.startStep());
        choreography.setLengthSteps(request.lengthSteps());
        if (request.windPace() != null) {
            choreography.setWindPace(request.windPace());
        }
        if (request.percussionPace() != null) {
            choreography.setPercussionPace(request.percussionPace());
        }
        if (request.flagBearerPace() != null) {
            choreography.setFlagBearerPace(request.flagBearerPace());
        }
    }

    private Map<AthleteCategory, Integer> positionCounts(Choreography c) {
        Map<AthleteCategory, Integer> counts = new HashMap<>();
        for (AthleteCategory category : AthleteCategory.values()) {
            counts.put(category, c.paceFor(category).positionsFor(c.getLengthSteps()));
        }
        return counts;
    }

    private ChoreographyDto dtoOf(Choreography choreography) {
        return numbered(choreographies.findAllByPieceIdOrderByStartStepAscNameAsc(choreography.getPieceId()))
                .stream().filter(d -> d.id().equals(choreography.getId())).findFirst().orElseThrow();
    }

    static List<ChoreographyDto> numbered(List<Choreography> ordered) {
        List<Choreography> sorted = new ArrayList<>(ordered);
        sorted.sort(Comparator.comparingInt(Choreography::getStartStep).thenComparing(Choreography::getName));
        List<ChoreographyDto> result = new ArrayList<>(sorted.size());
        for (int i = 0; i < sorted.size(); i++) {
            result.add(ChoreographyDto.of(sorted.get(i), i + 1));
        }
        return result;
    }

    // ---------------------------------------------------------------- movements

    @Transactional(readOnly = true)
    public List<MovementDto> listMovements(AuthUser user, UUID projectId, UUID choreographyId) {
        access.requireView(user, projectId);
        Choreography choreography = choreography(projectId, choreographyId);
        if (!seesDrafts(user, projectId)) {
            Piece piece = piece(projectId, choreography.getPieceId());
            boolean inProgress = piece.isDraft() || choreographies.findAllByPieceIdOrderByStartStepAscNameAsc(
                    piece.getId()).stream().anyMatch(Choreography::isDraft);
            if (inProgress) {
                throw ApiException.notFound("Choreography");
            }
        }
        return movements.findAllByChoreographyId(choreographyId).stream()
                .map(m -> new MovementDto(m.getAthleteId(), read(m.getPositions()))).toList();
    }

    /** Creates or replaces the movements of the given athletes; other athletes are untouched. */
    public List<MovementDto> putMovements(AuthUser user, UUID projectId, UUID choreographyId,
            List<MovementEntry> entries) {
        locks.requireLock(user, projectId);
        Choreography choreography = choreography(projectId, choreographyId);
        Piece piece = pieces.findById(choreography.getPieceId()).orElseThrow();
        Map<UUID, Athlete> athleteById = athletesById(projectId);
        List<Choreography> siblings = siblingsOf(choreography);
        Set<UUID> seen = new HashSet<>();
        List<MovementDto> result = new ArrayList<>();
        for (MovementEntry entry : entries) {
            if (!seen.add(entry.athleteId())) {
                throw ApiException.badRequest("duplicate_athlete", "Each athlete may appear only once");
            }
            Athlete athlete = athleteById.get(entry.athleteId());
            if (athlete == null) {
                throw ApiException.notFound("Athlete");
            }
            validateMovement(piece, choreography, athlete, entry.positions());
            checkNoOverlap(athlete, choreography, siblings);
            String positions = write(entry.positions());
            movements.findById(new Movement.Key(choreographyId, athlete.getId())).ifPresentOrElse(
                    m -> m.setPositions(positions),
                    () -> movements.save(new Movement(choreographyId, athlete.getId(), positions)));
            result.add(new MovementDto(athlete.getId(), entry.positions()));
        }
        touch.touch(projectId);
        return result;
    }

    public void deleteMovement(AuthUser user, UUID projectId, UUID choreographyId, UUID athleteId) {
        locks.requireLock(user, projectId);
        choreography(projectId, choreographyId);
        movements.findById(new Movement.Key(choreographyId, athleteId)).ifPresent(movements::delete);
        touch.touch(projectId);
    }

    /** Validation shared with the document import. */
    public static void validateMovement(Piece piece, Choreography choreography, Athlete athlete,
            List<Position> positions) {
        if (athlete.getCategory() == AthleteCategory.FLAG_BEARER && !piece.isFlagBearersInvolved()) {
            throw ApiException.badRequest("flag_bearers_not_involved",
                    "Flag bearers do not take part in the choreography of this piece");
        }
        int expected = choreography.paceFor(athlete.getCategory()).positionsFor(choreography.getLengthSteps());
        if (positions.size() != expected) {
            throw ApiException.badRequest("wrong_position_count", "Athlete " + athlete.getInitial()
                    + " needs " + expected + " positions (start + one per step), got " + positions.size());
        }
        if (!positions.stream().allMatch(Position::isFinite)) {
            throw ApiException.badRequest("invalid_position", "Positions must be finite numbers");
        }
    }

    /** An athlete cannot move in two choreographies that overlap in time (D36). */
    private void checkNoOverlap(Athlete athlete, Choreography choreography, List<Choreography> siblings) {
        List<UUID> overlapping = siblings.stream().filter(choreography::overlaps).map(Choreography::getId).toList();
        if (!overlapping.isEmpty() && movements.existsByChoreographyIdInAndAthleteId(overlapping, athlete.getId())) {
            throw ApiException.conflict("overlapping_movement", "Athlete " + athlete.getInitial()
                    + " already moves in another choreography overlapping this one in time");
        }
    }

    private List<Choreography> siblingsOf(Choreography choreography) {
        return choreographies.findAllByPieceIdOrderByStartStepAscNameAsc(choreography.getPieceId()).stream()
                .filter(c -> !c.getId().equals(choreography.getId())).toList();
    }

    // ---------------------------------------------------------------- helpers

    private Map<UUID, Athlete> athletesById(UUID projectId) {
        Map<UUID, Athlete> map = new HashMap<>();
        athletes.findAllByProjectIdOrderByCategoryAscSortOrderAscNameAsc(projectId).forEach(a -> map.put(a.getId(), a));
        return map;
    }

    private Athlete athlete(UUID projectId, UUID athleteId) {
        return athletes.findById(athleteId).filter(a -> a.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Athlete"));
    }

    private Piece piece(UUID projectId, UUID pieceId) {
        return pieces.findById(pieceId).filter(p -> p.getProjectId().equals(projectId))
                .orElseThrow(() -> ApiException.notFound("Piece"));
    }

    private Choreography choreography(UUID projectId, UUID choreographyId) {
        Choreography choreography = choreographies.findById(choreographyId)
                .orElseThrow(() -> ApiException.notFound("Choreography"));
        piece(projectId, choreography.getPieceId());
        return choreography;
    }

    public List<Position> read(String positions) {
        return json.readValue(positions, POSITIONS);
    }

    public String write(List<Position> positions) {
        return json.writeValueAsString(positions);
    }
}
