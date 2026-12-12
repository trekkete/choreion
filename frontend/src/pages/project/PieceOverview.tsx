import { Box, Chip, Paper, Tooltip, Typography } from '@mui/material'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { PieceDoc, ProjectDocument } from '../../api/types'
import {
  choreographySeconds,
  effectiveMeritClass,
  endStep,
  orderedChoreographies,
} from '../../domain/rules'
import { EditorToolbar } from '../../editor/EditorToolbar'
import { useEditor } from '../../editor/editorStore'
import { FieldCanvas } from '../../editor/FieldCanvas'
import { StepScrubber } from '../../editor/StepScrubber'
import { WarningsPanel } from '../../editor/WarningsPanel'
import { useProjectUi } from './projectUi'

interface Props {
  /** Document with unsaved local changes applied. */
  doc: ProjectDocument
  piece: PieceDoc | null
  editing: boolean
  /** Regulation hints are shown to admins/editors. */
  showWarnings: boolean
}

/** Centre of the project page: piece summary, timeline, editor toolbar, field and step scrubber. */
export function PieceOverview({ doc, piece, editing, showWarnings }: Props) {
  const { t } = useTranslation()
  const { choreographyId, selectChoreography } = useProjectUi()
  const setBeat = useEditor((s) => s.setBeat)
  const setStepIndex = useEditor((s) => s.setStepIndex)

  useEffect(() => {
    setBeat(0)
    setStepIndex(null)
  }, [choreographyId, setBeat, setStepIndex])

  const sortedPieces = [...doc.pieces].sort((a, b) => a.sortOrder - b.sortOrder)
  const pieceIndex = piece ? sortedPieces.findIndex((p) => p.id === piece.id) : 0
  const choreographies = piece ? orderedChoreographies(piece) : []
  const selected = choreographies.find((c) => c.id === choreographyId) ?? null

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
            seconds: choreographySeconds(selected.lengthSteps, piece.bpm).toFixed(1),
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
      <FieldCanvas
        doc={doc}
        piece={piece}
        pieceIndex={pieceIndex}
        choreography={selected}
        editable={editing}
      />
      {selected && <StepScrubber choreography={selected} />}
      {showWarnings && piece && selected && (
        <WarningsPanel doc={doc} pieceId={piece.id} choreographyId={selected.id} />
      )}
    </Box>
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
  // Slow steps available in the piece (a slow step = 2 beats), at least up to the last choreography.
  const pieceSteps = Math.ceil((piece.durationSeconds * piece.bpm) / 120)
  const total = Math.max(pieceSteps, ...choreographies.map(endStep), 1)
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
        <Chip size="small" label={`${piece.bpm} BPM`} variant="outlined" />
        <Chip
          size="small"
          label={`${t('project.durationShort')} ${t('common.seconds', { value: piece.durationSeconds })}`}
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
        </Box>
      </Paper>
    </>
  )
}
