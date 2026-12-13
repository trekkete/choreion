import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Slider,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditor } from './editorStore'
import {
  distributeMovement,
  presetRange,
  setMovements,
  type DistributePreset,
  type EditContext,
} from './operations'
import { HelpLink } from '../help/HelpLink'

interface Props {
  ctx: EditContext
  athleteIds: string[]
  onClose: () => void
}

type Preset = 'decisive' | DistributePreset

const DRIFT_MARKS = [0, 0.1, 0.2, 0.3]

/**
 * Distribution of the movement over the choreography (D74): the athlete moves decisively in a range
 * of steps and stands still (or keeps moving slightly) before and after.
 */
export function DistributeDialog({ ctx, athleteIds, onClose }: Props) {
  const { t } = useTranslation()
  const n = ctx.choreography.lengthSteps
  const editor = useEditor()
  const [preset, setPreset] = useState<Preset | null>('decisive')
  const [range, setRange] = useState<[number, number]>(presetRange('middle', n))
  const [drift, setDrift] = useState(0)
  const [faceJury, setFaceJury] = useState(editor.faceJury)

  const choosePreset = (value: Preset | null) => {
    if (!value) return
    setPreset(value)
    if (value !== 'decisive') setRange(presetRange(value, n))
  }

  const apply = () => {
    const entries = athleteIds
      .map((id) => ({
        athleteId: id,
        positions: distributeMovement(ctx, id, {
          range: preset === 'decisive' ? null : range,
          drift,
          faceJury,
        }),
      }))
      .filter((e) => e.positions !== null)
    if (entries.length > 0) editor.apply(setMovements(ctx, entries, 'distribute'))
    onClose()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('editor.distribute.title')}
        <HelpLink topic="distribute" />
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {t('editor.distribute.intro', { count: athleteIds.length })}
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={preset}
          onChange={(_, v: Preset | null) => choosePreset(v)}
          sx={{ flexWrap: 'wrap' }}
        >
          {(['decisive', 'all', 'start', 'middle', 'end'] as const).map((p) => (
            <ToggleButton key={p} value={p}>
              {t(`editor.distribute.presets.${p}`)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Box>
          <Typography variant="body2" gutterBottom>
            {preset === 'decisive'
              ? t('editor.distribute.decisiveHint')
              : t('editor.distribute.range', { from: range[0], to: range[1] })}
          </Typography>
          <Slider
            value={range}
            min={0}
            max={n}
            step={1}
            marks
            disableSwap
            disabled={preset === 'decisive'}
            valueLabelDisplay="auto"
            onChange={(_, v) => {
              const [a, b] = v as number[]
              setRange([a, Math.max(b, a + 1)])
              setPreset(null)
            }}
            getAriaLabel={(i) => t(i === 0 ? 'editor.distribute.from' : 'editor.distribute.to')}
          />
        </Box>
        <Box>
          <Typography variant="body2" gutterBottom>
            {t('editor.distribute.drift')}
          </Typography>
          <Slider
            value={drift}
            min={0}
            max={0.3}
            step={0.05}
            marks={DRIFT_MARKS.map((value) => ({
              value,
              label: value === 0 ? t('editor.distribute.still') : `${Math.round(value * 100)}%`,
            }))}
            onChange={(_, v) => setDrift(v as number)}
            aria-label={t('editor.distribute.drift')}
          />
        </Box>
        <FormControlLabel
          control={<Checkbox checked={faceJury} onChange={(e) => setFaceJury(e.target.checked)} />}
          label={t('editor.distribute.faceJury')}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={apply}>
          {t('common.apply')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
