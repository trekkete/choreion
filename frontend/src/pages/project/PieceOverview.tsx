import { Box, Chip, Paper, Tooltip, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { PieceDoc, ProjectSettings } from '../../api/types'
import {
  choreographySeconds,
  effectiveMeritClass,
  endStep,
  orderedChoreographies,
  paceFor,
} from '../../domain/rules'
import { FieldPreview } from './FieldPreview'
import { useProjectUi } from './projectUi'

interface Props {
  piece: PieceDoc | null
  settings: ProjectSettings
}

/** Centre of the project page: piece summary, timeline of choreographies and pauses, field. */
export function PieceOverview({ piece, settings }: Props) {
  const { t } = useTranslation()
  const { choreographyId, selectChoreography } = useProjectUi()

  if (!piece) {
    return (
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        <Typography color="text.secondary">{t('project.selectPiece')}</Typography>
        <FieldPreview settings={settings} />
      </Box>
    )
  }

  const choreographies = orderedChoreographies(piece)
  const selected = choreographies.find((c) => c.id === choreographyId) ?? null
  // Slow steps available in the piece (a slow step = 2 beats), at least up to the last choreography.
  const pieceSteps = Math.ceil((piece.durationSeconds * piece.bpm) / 120)
  const total = Math.max(pieceSteps, ...choreographies.map(endStep), 1)
  const meritClass = effectiveMeritClass(piece)

  const segments: Array<
    { kind: 'pause'; from: number; to: number } | { kind: 'choreo'; index: number }
  > = []
  let cursor = 1
  choreographies.forEach((c, index) => {
    if (c.startStep > cursor) segments.push({ kind: 'pause', from: cursor, to: c.startStep - 1 })
    segments.push({ kind: 'choreo', index })
    cursor = Math.max(cursor, endStep(c) + 1)
  })
  if (cursor <= total) segments.push({ kind: 'pause', from: cursor, to: total })

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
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

      <Paper variant="outlined" sx={{ p: 1 }}>
        <Box sx={{ position: 'relative', height: 40 }}>
          {choreographies.map((c, index) => {
            const isSelected = c.id === choreographyId
            return (
              <Tooltip
                key={c.id}
                title={`${index + 1}. ${c.name} · ${t('project.stepsRange', { from: c.startStep, to: endStep(c) })}`}
              >
                <Box
                  role="button"
                  onClick={() => selectChoreography(c.id)}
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
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
          {segments
            .map((s) =>
              s.kind === 'pause'
                ? t('project.pause', { steps: s.to - s.from + 1 })
                : `${s.index + 1}: ${choreographies[s.index].lengthSteps}`,
            )
            .join(' · ')}
        </Typography>
      </Paper>

      {selected && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1">
            {choreographies.indexOf(selected) + 1}. {selected.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('project.stepsRange', { from: selected.startStep, to: endStep(selected) })} ·{' '}
            {t('project.stepsSummary', {
              steps: selected.lengthSteps,
              seconds: choreographySeconds(selected.lengthSteps, piece.bpm).toFixed(1),
            })}{' '}
            · {t('project.movingAthletes', { count: selected.movements.length })}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('project.windPace')}: {t(`paces.${paceFor(selected, 'WIND')}`)} ·{' '}
            {t('project.percussionPace')}: {t(`paces.${paceFor(selected, 'PERCUSSION')}`)}
            {piece.flagBearersInvolved &&
              ` · ${t('project.flagBearerPace')}: ${t(`paces.${paceFor(selected, 'FLAG_BEARER')}`)}`}
          </Typography>
        </Paper>
      )}

      <FieldPreview settings={settings} />
    </Box>
  )
}
