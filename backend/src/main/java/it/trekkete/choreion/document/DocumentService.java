package it.trekkete.choreion.document;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.content.Athlete;
import it.trekkete.choreion.content.AthleteRepository;
import it.trekkete.choreion.content.Choreography;
import it.trekkete.choreion.content.ChoreographyRepository;
import it.trekkete.choreion.content.ContentService;
import it.trekkete.choreion.content.Movement;
import it.trekkete.choreion.content.Position;
import it.trekkete.choreion.content.MovementRepository;
import it.trekkete.choreion.content.Piece;
import it.trekkete.choreion.content.PieceRepository;
import it.trekkete.choreion.content.AudioFiles;
import it.trekkete.choreion.content.PieceAudio;
import it.trekkete.choreion.content.PieceAudioRepository;
import it.trekkete.choreion.content.TempoMap;
import it.trekkete.choreion.document.ProjectDocument.AthleteDoc;
import it.trekkete.choreion.document.ProjectDocument.AudioRef;
import it.trekkete.choreion.document.ProjectDocument.ChoreographyDoc;
import it.trekkete.choreion.document.ProjectDocument.MovementDoc;
import it.trekkete.choreion.document.ProjectDocument.PieceDoc;
import it.trekkete.choreion.document.ProjectDocument.ProjectInfo;
import it.trekkete.choreion.project.Project;
import it.trekkete.choreion.project.ProjectRepository;
import it.trekkete.choreion.project.ProjectService;
import it.trekkete.choreion.settings.AppSettingsService;

/**
 * Converts between the database and {@link ProjectDocument}, and replaces a project's content
 * from a document (import, snapshot restore). Authorization is the caller's job.
 */
@Service
@Transactional
public class DocumentService {

    private final ProjectRepository projects;
    private final AthleteRepository athletes;
    private final PieceRepository pieces;
    private final ChoreographyRepository choreographies;
    private final MovementRepository movements;
    private final ProjectService projectService;
    private final ContentService contentService;
    private final Validator validator;
    private final PieceAudioRepository audios;
    private final Clock clock;

    public DocumentService(ProjectRepository projects, AthleteRepository athletes, PieceRepository pieces,
            ChoreographyRepository choreographies, MovementRepository movements, ProjectService projectService,
            ContentService contentService, Validator validator, Clock clock, PieceAudioRepository audios) {
        this.projects = projects;
        this.athletes = athletes;
        this.pieces = pieces;
        this.choreographies = choreographies;
        this.movements = movements;
        this.projectService = projectService;
        this.contentService = contentService;
        this.validator = validator;
        this.audios = audios;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ProjectDocument build(UUID projectId) {
        Project project = projects.findById(projectId).orElseThrow(() -> ApiException.notFound("Project"));
        List<AthleteDoc> athleteDocs = athletes.findAllByProjectIdOrderByCategoryAscSortOrderAscNameAsc(projectId)
                .stream()
                .map(a -> new AthleteDoc(a.getId(), a.getName(), a.getInitial(), a.getCategory(), a.getSortOrder()))
                .toList();
        List<Piece> pieceList = pieces.findAllByProjectIdOrderBySortOrderAsc(projectId);
        Map<UUID, List<Choreography>> choreosByPiece = choreographies
                .findAllByPieceIdIn(pieceList.stream().map(Piece::getId).toList()).stream()
                .collect(Collectors.groupingBy(Choreography::getPieceId));
        List<UUID> choreoIds = choreosByPiece.values().stream().flatMap(List::stream).map(Choreography::getId).toList();
        Map<UUID, List<Movement>> movementsByChoreo = choreoIds.isEmpty() ? Map.of()
                : movements.findAllByChoreographyIdIn(choreoIds).stream()
                        .collect(Collectors.groupingBy(Movement::getChoreographyId));
        Map<UUID, PieceAudio.Info> audioByPiece = new HashMap<>();
        audios.findInfoByPieceIdIn(pieceList.stream().map(Piece::getId).toList())
                .forEach(a -> audioByPiece.put(a.pieceId(), a));
        List<PieceDoc> pieceDocs = pieceList.stream().map(p -> new PieceDoc(p.getId(), p.getName(), p.getSortOrder(),
                p.getSection(), p.getBpm(), p.getLengthSteps(), p.getTempoChanges(), p.getMeritClassOverride(),
                p.isFlagBearersInvolved(),
                choreosByPiece.getOrDefault(p.getId(), List.of()).stream()
                        .sorted(Comparator.comparingInt(Choreography::getStartStep).thenComparing(Choreography::getName))
                        .map(c -> new ChoreographyDoc(c.getId(), c.getName(), c.getStartStep(), c.getLengthSteps(),
                                c.getWindPace(), c.getPercussionPace(), c.getFlagBearerPace(),
                                movementsByChoreo.getOrDefault(c.getId(), List.of()).stream()
                                        .sorted(Comparator.comparing(Movement::getAthleteId))
                                        .map(m -> new MovementDoc(m.getAthleteId(), contentService.read(m.getPositions())))
                                        .toList(),
                                c.isDraft(), c.getPublishedAt()))
                        .toList(),
                p.getAudioOffsetMs(), audioRef(audioByPiece.get(p.getId())), p.isDraft(), p.getPublishedAt(),
                false, null))
                .toList();
        return new ProjectDocument(new ProjectInfo(project.getId(), project.getName(), project.getDescription(),
                projectService.readSettings(project)), athleteDocs, pieceDocs);
    }

    /**
     * The document as an athlete sees it (#108): a piece that is a draft or has a draft choreography
     * is "in progress": no choreographies, only where everyone is at its end ({@code carry}), so that
     * the next published piece starts from the real positions.
     */
    public static ProjectDocument forAthletes(ProjectDocument full) {
        Map<UUID, Position> last = new HashMap<>();
        List<PieceDoc> out = new java.util.ArrayList<>();
        for (PieceDoc piece : full.pieces()) {
            for (ChoreographyDoc c : piece.choreographies()) {
                for (MovementDoc m : c.movements()) {
                    last.put(m.athleteId(), m.positions().get(m.positions().size() - 1));
                }
            }
            boolean inProgress = piece.draft() || piece.choreographies().stream().anyMatch(ChoreographyDoc::draft);
            if (inProgress) {
                List<ProjectDocument.CarryDoc> carry = last.entrySet().stream()
                        .map(e -> new ProjectDocument.CarryDoc(e.getKey(), e.getValue()))
                        .sorted(Comparator.comparing(ProjectDocument.CarryDoc::athleteId)).toList();
                out.add(piece.with(List.of(), true, carry));
            } else {
                out.add(piece);
            }
        }
        return new ProjectDocument(full.project(), full.athletes(), out);
    }

    /** Creates a brand-new project of {@code ownerId} from a document (all ids regenerated). */
    public Project createFrom(UUID ownerId, ProjectDocument document) {
        return createFrom(ownerId, document, Map.of());
    }

    /** As {@link #createFrom(UUID, ProjectDocument)}, with the audio files of the archive (path → bytes). */
    public Project createFrom(UUID ownerId, ProjectDocument document, Map<String, byte[]> media) {
        validate(document);
        Project project = new Project(UUID.randomUUID(), ownerId, document.project().name().trim(),
                document.project().description(), projectService.writeSettings(document.project().settings().normalized()),
                Instant.now(clock));
        projects.save(project);
        Map<UUID, UUID> pieceIds = insertContent(project.getId(), document, newIdMapper(), Set.of());
        restoreAudio(document, pieceIds, media, Map.of());
        return project;
    }

    /**
     * Replaces the content of an existing project. If the document comes from the same project
     * (same project id: re-import or snapshot restore) ids are kept, so user-athlete mappings of
     * athletes still present survive; otherwise every id is regenerated.
     */
    public void replace(UUID projectId, ProjectDocument document) {
        replace(projectId, document, Map.of());
    }

    /**
     * As {@link #replace(UUID, ProjectDocument)}, with the audio files of the archive. Audio missing
     * from the archive is kept for pieces that still exist in the same project (snapshot restore).
     */
    public void replace(UUID projectId, ProjectDocument document, Map<String, byte[]> media) {
        validate(document);
        Project project = projects.findById(projectId).orElseThrow(() -> ApiException.notFound("Project"));
        boolean sameProject = document.project().id().equals(projectId);
        project.setName(document.project().name().trim());
        project.setDescription(document.project().description());
        project.setSettings(projectService.writeSettings(document.project().settings().normalized()));
        project.touch(Instant.now(clock));

        Map<UUID, PieceAudio> existingAudio = new HashMap<>();
        audios.findAllByPieceIdIn(pieces.findAllByProjectIdOrderBySortOrderAsc(projectId).stream().map(Piece::getId).toList())
                .forEach(a -> existingAudio.put(a.getPieceId(), a));
        pieces.deleteAllByProjectId(projectId);
        Set<UUID> existingAthletes;
        if (sameProject) {
            Set<UUID> keep = document.athletes().stream().map(AthleteDoc::id).collect(Collectors.toSet());
            if (keep.isEmpty()) {
                athletes.deleteAllByProjectId(projectId);
            } else {
                athletes.deleteByProjectIdAndIdNotIn(projectId, keep);
            }
            existingAthletes = athletes.findAllByProjectIdOrderByCategoryAscSortOrderAscNameAsc(projectId).stream()
                    .map(Athlete::getId).collect(Collectors.toSet());
        } else {
            athletes.deleteAllByProjectId(projectId);
            existingAthletes = Set.of();
        }
        Map<UUID, UUID> pieceIds = insertContent(projectId, document,
                sameProject ? Function.identity() : newIdMapper(), existingAthletes);
        restoreAudio(document, pieceIds, media, sameProject ? existingAudio : Map.of());
    }

    /** Saves the audio of each piece from the archive, or keeps the previous one (same piece id). */
    private void restoreAudio(ProjectDocument document, Map<UUID, UUID> pieceIds, Map<String, byte[]> media,
            Map<UUID, PieceAudio> previous) {
        for (PieceDoc pieceDoc : document.pieces()) {
            UUID pieceId = pieceIds.get(pieceDoc.id());
            byte[] bytes = pieceDoc.audio() == null ? null : media.get(pieceDoc.audio().path());
            if (bytes != null) {
                // Files restored from an archive are bounded by the upload limit, not the current setting.
                AudioFiles.checkSize(bytes.length, AppSettingsService.UPLOAD_LIMIT_MB);
                audios.save(new PieceAudio(pieceId, pieceDoc.audio().fileName(),
                        AudioFiles.mimeOf(pieceDoc.audio().fileName()), bytes, Instant.now(clock)));
            } else if (previous.containsKey(pieceId)) {
                PieceAudio old = previous.get(pieceId);
                audios.save(new PieceAudio(pieceId, old.getFileName(), old.getMime(), old.getContent(), old.getUploadedAt()));
            }
        }
    }

    /** Archive entry name of a piece's audio. */
    public static String audioPath(UUID pieceId, String mime) {
        return "audio/" + pieceId + "." + AudioFiles.extensionOf(mime);
    }

    private static AudioRef audioRef(PieceAudio.Info info) {
        return info == null ? null : new AudioRef(audioPath(info.pieceId(), info.mime()), info.fileName(), info.mime());
    }

    /** Audio files of the project's pieces as archive entries (path → bytes). */
    @Transactional(readOnly = true)
    public Map<String, byte[]> audioFiles(UUID projectId) {
        Map<String, byte[]> files = new HashMap<>();
        audios.findAllByPieceIdIn(pieces.findAllByProjectIdOrderBySortOrderAsc(projectId).stream().map(Piece::getId).toList())
                .forEach(a -> files.put(audioPath(a.getPieceId(), a.getMime()), a.getContent()));
        return files;
    }

    /** Audio of the pieces in the document only (draft pieces are left out of files, #108). */
    public Map<String, byte[]> audioFiles(UUID projectId, ProjectDocument document) {
        Set<String> paths = document.pieces().stream().filter(p -> p.audio() != null)
                .map(p -> p.audio().path()).collect(Collectors.toSet());
        Map<String, byte[]> files = audioFiles(projectId);
        files.keySet().retainAll(paths);
        return files;
    }

    private Map<UUID, UUID> insertContent(UUID projectId, ProjectDocument document, Function<UUID, UUID> ids,
            Set<UUID> existingAthletes) {
        Map<UUID, UUID> pieceIds = new HashMap<>();
        Map<UUID, Athlete> athleteByDocId = new HashMap<>();
        for (AthleteDoc doc : document.athletes()) {
            UUID id = ids.apply(doc.id());
            Athlete athlete = existingAthletes.contains(id) ? athletes.findById(id).orElseThrow()
                    : new Athlete(id, projectId);
            athlete.setName(doc.name().trim());
            athlete.setInitial(doc.initial().trim());
            athlete.setCategory(doc.category());
            athlete.setSortOrder(doc.sortOrder());
            athleteByDocId.put(doc.id(), athletes.save(athlete));
        }
        athletes.flush();
        for (PieceDoc pieceDoc : document.pieces()) {
            Piece piece = new Piece(ids.apply(pieceDoc.id()), projectId);
            piece.setName(pieceDoc.name().trim());
            piece.setSortOrder(pieceDoc.sortOrder());
            piece.setSection(pieceDoc.section());
            piece.setBpm(pieceDoc.bpm());
            piece.setLengthSteps(pieceDoc.lengthSteps());
            piece.setTempoChanges(pieceDoc.tempoChanges());
            piece.setMeritClassOverride(pieceDoc.meritClassOverride());
            piece.setFlagBearersInvolved(pieceDoc.flagBearersInvolved());
            piece.setAudioOffsetMs(pieceDoc.audioOffsetMs());
            piece.setDraft(pieceDoc.draft(), Instant.now(clock));
            pieces.save(piece);
            pieceIds.put(pieceDoc.id(), piece.getId());
            for (ChoreographyDoc choreoDoc : pieceDoc.choreographies()) {
                Choreography choreography = new Choreography(ids.apply(choreoDoc.id()), piece.getId());
                choreography.setName(choreoDoc.name().trim());
                choreography.setStartStep(choreoDoc.startStep());
                choreography.setLengthSteps(choreoDoc.lengthSteps());
                choreography.setWindPace(choreoDoc.windPace());
                choreography.setPercussionPace(choreoDoc.percussionPace());
                choreography.setFlagBearerPace(choreoDoc.flagBearerPace());
                choreography.setDraft(choreoDoc.draft(), Instant.now(clock));
                choreographies.save(choreography);
                for (MovementDoc movementDoc : choreoDoc.movements()) {
                    Athlete athlete = athleteByDocId.get(movementDoc.athleteId());
                    movements.save(new Movement(choreography.getId(), athlete.getId(),
                            contentService.write(movementDoc.positions())));
                }
            }
        }
        pieces.flush();
        return pieceIds;
    }

    /** Full validation of a document before it touches the database. */
    public void validate(ProjectDocument document) {
        Set<ConstraintViolation<ProjectDocument>> violations = validator.validate(document);
        if (!violations.isEmpty()) {
            ConstraintViolation<ProjectDocument> first = violations.iterator().next();
            throw ApiException.badRequest("invalid_document",
                    "Invalid project document: " + first.getPropertyPath() + " " + first.getMessage());
        }
        Set<UUID> allIds = new HashSet<>();
        Map<UUID, Athlete> athleteById = new HashMap<>();
        Set<String> initials = new HashSet<>();
        for (AthleteDoc doc : document.athletes()) {
            requireUnique(allIds, doc.id());
            if (!initials.add(doc.category() + ":" + doc.initial().trim())) {
                throw ApiException.badRequest("invalid_document",
                        "Duplicate initial " + doc.initial() + " in category " + doc.category());
            }
            Athlete athlete = new Athlete(doc.id(), document.project().id());
            athlete.setInitial(doc.initial().trim());
            athlete.setCategory(doc.category());
            athleteById.put(doc.id(), athlete);
        }
        for (PieceDoc pieceDoc : document.pieces()) {
            requireUnique(allIds, pieceDoc.id());
            Piece piece = new Piece(pieceDoc.id(), document.project().id());
            piece.setFlagBearersInvolved(pieceDoc.flagBearersInvolved());
            TempoMap.validate(pieceDoc.tempoChanges());
            List<Choreography> timeline = new ArrayList<>();
            Map<UUID, Set<UUID>> movingAthletes = new HashMap<>();
            for (ChoreographyDoc choreoDoc : pieceDoc.choreographies()) {
                requireUnique(allIds, choreoDoc.id());
                Choreography choreography = new Choreography(choreoDoc.id(), pieceDoc.id());
                choreography.setStartStep(choreoDoc.startStep());
                choreography.setLengthSteps(choreoDoc.lengthSteps());
                choreography.setWindPace(choreoDoc.windPace());
                choreography.setPercussionPace(choreoDoc.percussionPace());
                choreography.setFlagBearerPace(choreoDoc.flagBearerPace());
                Set<UUID> moving = new HashSet<>();
                for (MovementDoc movementDoc : choreoDoc.movements()) {
                    Athlete athlete = athleteById.get(movementDoc.athleteId());
                    if (athlete == null) {
                        throw ApiException.badRequest("invalid_document",
                                "Movement references unknown athlete " + movementDoc.athleteId());
                    }
                    if (!moving.add(athlete.getId())) {
                        throw ApiException.badRequest("invalid_document", "Athlete " + athlete.getInitial()
                                + " has two movements in the same choreography");
                    }
                    ContentService.validateMovement(piece, choreography, athlete, movementDoc.positions());
                }
                for (Choreography other : timeline) {
                    if (choreography.overlaps(other)) {
                        Set<UUID> common = new HashSet<>(moving);
                        common.retainAll(movingAthletes.get(other.getId()));
                        if (!common.isEmpty()) {
                            throw ApiException.badRequest("invalid_document", "Athlete "
                                    + athleteById.get(common.iterator().next()).getInitial()
                                    + " moves in two overlapping choreographies");
                        }
                    }
                }
                timeline.add(choreography);
                movingAthletes.put(choreography.getId(), moving);
            }
        }
    }

    private static void requireUnique(Set<UUID> ids, UUID id) {
        if (!ids.add(id)) {
            throw ApiException.badRequest("invalid_document", "Duplicate id " + id);
        }
    }

    private static Function<UUID, UUID> newIdMapper() {
        Map<UUID, UUID> mapping = new HashMap<>();
        return old -> mapping.computeIfAbsent(old, k -> UUID.randomUUID());
    }
}
