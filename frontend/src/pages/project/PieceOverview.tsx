import { Box, Chip, Paper, Tooltip, Typography } from '@mui/material'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChoreographyDoc, PieceDoc, ProjectDocument } from '../../api/types'
import {
  effectiveMeritClass,
  endStep,
  orderedChoreographies,
  pieceDurationSeconds,
  pieceSlowSteps,
} from '../../domain/rules'
import { bpmLabel, choreographySeconds } from '../../domain/tempo'
import { beatCount, startBeat } from '../../domain/timeline'
import { EditorToolbar } from '../../editor/EditorToolbar'
import { useEditor } from '../../editor/editorStore'
import { FieldCanvas } from '../../editor/FieldCanvas'
import { StepScrubber } from '../../editor/StepScrubber'
import { WarningsPanel } from '../../editor/WarningsPanel'
import { choreographyAt } from '../../playback/clock'
import { PlaybackBar } from '../../playback/PlaybackBar'
import { usePlayback } from '../../playback/playbackStore'
import { useProjectUi } from './projectUi'

interface Props {
  /** Document with unsaved local changes applied. */
  doc: ProjectDocument
  piece: PieceDoc | null
  editing: boolean
  /** Regulation hints are shown to admins/editors. */
  showWarnings: boolean
  /** The user's own athlete (highlighted in playback). */
  myAthleteId: string | null
}

/** Centre of the project page: piece summary, timeline, field with editor or playback controls. */
export function PieceOverview({ doc, piece, editing, showWarnings, myAthleteId }: Props) {
  const { t } = useTranslation()
  const { choreographyId, selectChoreography } = useProjectUi()
  const setEditorBeat = useEditor((s) => s.setBeat)
  const setStepIndex = useEditor((s) => s.setStepIndex)

  const sortedPieces = [...doc.pieces].sort((a, b) => a.sortOrder - b.sortOrder)
  const pieceIndex = piece ? sortedPieces.findIndex((p) => p.id === piece.id) : 0
  const choreographies = piece ? orderedChoreographies(piece) : []
  const selected = choreographies.find((c) => c.id === choreographyId) ?? null

  // Selecting a choreography moves the editor to its start and the playhead to its first beat.
  const selectedStart = selected ? startBeat(selected) : null
  useEffect(() => {
    setEditorBeat(0)
    setStepIndex(null)
    if (selectedStart !== null) usePlayback.getState().stop(selectedStart)
  }, [choreographyId, selectedStart, setEditorBeat, setStepIndex])
  useEffect(() => {
    usePlayback.getState().stop(0)
  }, [piece?.id])

  return (
    <Box
      sx={{
        p: 1.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        flex: 1,
        minWidth: 0,
        minHeight: 0,
      }}
    >
      {!piece && <Typography color="text.secondary">{t('project.selectPiece')}</Typography>}
      {piece && (
        <PieceHeader piece={piece} selectedId={choreographyId} onSelect={selectChoreography} />
      )}
      {piece && selected && (
        <Typography variant="body2" color="text.secondary">
          <strong>
            {choreographies.indexOf(selected) + 1}. {selected.name}
          </strong>{' '}
          · {t('project.stepsRange', { from: selected.startStep, to: endStep(selected) })} ·{' '}
          {t('project.stepsSummary', {
            steps: selected.lengthSteps,
            seconds: choreographySeconds(piece, selected).toFixed(1),
          })}{' '}
          · {t('project.movingAthletes', { count: selected.movements.length })}
        </Typography>
      )}
      {editing && piece && selected && (
        <EditorToolbar doc={doc} pieceId={piece.id} choreographyId={selected.id} />
      )}
      {editing && piece && !selected && (
        <Typography variant="body2" color="text.secondary">
          {t('editor.selectChoreography')}
        </Typography>
      )}
      {editing ? (
        <EditingField doc={doc} piece={piece} pieceIndex={pieceIndex} choreography={selected} />
      ) : (
        <PlaybackField
          doc={doc}
          piece={piece}
          pieceIndex={pieceIndex}
          selected={selected}
          myAthleteId={myAthleteId}
        />
      )}
      {editing && selected && <StepScrubber choreography={selected} />}
      {!editing && piece && (
        <PlaybackBar
          piece={piece}
          choreography={selected}
          athletes={doc.athletes}
          doc={doc}
          pieceIndex={pieceIndex}
          highlightId={myAthleteId}
        />
      )}
      {showWarnings && piece && selected && (
        <WarningsPanel doc={doc} pieceId={piece.id} choreographyId={selected.id} />
      )}
    </Box>
  )
}

interface FieldProps {
  doc: ProjectDocument
  piece: PieceDoc | null
  pieceIndex: number
}

/** Field while editing: jury view at the editor's step. */
function EditingField({
  doc,
  piece,
  pieceIndex,
  choreography,
}: FieldProps & { choreography: ChoreographyDoc | null }) {
  const editorBeat = useEditor((s) => s.beat)
  const beat = choreography
    ? startBeat(choreography) + Math.min(editorBeat, beatCount(choreography))
    : 0
  return (
    <FieldCanvas
      doc={doc}
      piece={piece}
      pieceIndex={pieceIndex}
      choreography={choreography}
      editable
      beat={beat}
    />
  )
}

/** Field in playback: subscribes to the playhead so only the canvas re-renders while playing. */
function PlaybackField({
  doc,
  piece,
  pieceIndex,
  selected,
  myAthleteId,
}: FieldProps & { selected: ChoreographyDoc | null; myAthleteId: string | null }) {
  const { beat, smooth, view, athleteId, freeRotation, focusRequest, showPaths } = usePlayback()
  const running = piece ? (choreographyAt(piece, beat)?.choreography ?? selected) : null
  return (
    <FieldCanvas
      doc={doc}
      piece={piece}
      pieceIndex={pieceIndex}
      choreography={running}
      editable={false}
      beat={beat}
      smooth={smooth}
      viewMode={view}
      followId={athleteId}
      freeRotation={freeRotation}
      focusRequest={focusRequest}
      showPaths={showPaths}
      highlightId={myAthleteId}
    />
  )
}

function PieceHeader({
  piece,
  selectedId,
  onSelect,
}: {
  piece: PieceDoc
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const { t } = useTranslation()
  const choreographies = orderedChoreographies(piece)
  // Slow steps of the piece, at least up to the last choreography.
  const total = Math.max(pieceSlowSteps(piece), ...choreographies.map(endStep), 1)
  const meritClass = effectiveMeritClass(piece)
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h6" sx={{ mr: 1 }}>
          {piece.name}
        </Typography>
        <Chip size="small" label={t(`sections.${piece.section}`)} />
        <Chip
          size="small"
          label={`${t('project.meritClass')} ${meritClass ?? '—'}`}
          color="primary"
          variant="outlined"
        />
        <Chip size="small" label={bpmLabel(piece)} variant="outlined" />
        <Chip
          size="small"
          label={`${t('project.stepsShort', { steps: piece.lengthSteps })} · ${t('common.seconds', { value: pieceDurationSeconds(piece) })}`}
          variant="outlined"
        />
        {!piece.flagBearersInvolved && (
          <Typography variant="caption" color="text.secondary">
            {t('project.flagBearersHidden')}
          </Typography>
        )}
      </Box>
      <Paper variant="outlined" sx={{ p: 0.5 }}>
        <Box sx={{ position: 'relative', height: 26 }} aria-label={t('project.timeline')}>
          {choreographies.map((c, index) => {
            const isSelected = c.id === selectedId
            return (
              <Tooltip
                key={c.id}
                title={`${index + 1}. ${c.name} · ${t('project.stepsRange', { from: c.startStep, to: endStep(c) })}`}
              >
                <Box
                  role="button"
                  onClick={() => onSelect(c.id)}
                  sx={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${((c.startStep - 1) / total) * 100}%`,
                    width: `${(c.lengthSteps / total) * 100}%`,
                    bgcolor: isSelected ? 'primary.main' : 'primary.light',
                    color: 'primary.contrastText',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'background.paper',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    fontSize: 12,
                    opacity: isSelected ? 1 : 0.8,
                  }}
                >
                  {index + 1}
                </Box>
              </Tooltip>
            )
          })}
          <PlayheadMarker total={total} />
        </Box>
      </Paper>
    </>
  )
}

/** Current playback position on the piece timeline. */
function PlayheadMarker({ total }: { total: number }) {
  const beat = usePlayback((s) => s.beat)
  const slowPosition = Math.min(total, (beat + 1) / 2)
  if (beat <= 0) return null
  return (
    <Box
      sx={{
        position: 'absolute',
        top: -2,
        bottom: -2,
        width: 2,
        bgcolor: 'secondary.main',
        left: `${(slowPosition / total) * 100}%`,
        pointerEvents: 'none',
      }}
    />
  )
}
