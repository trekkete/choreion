import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore'
import NavigateNextIcon from '@mui/icons-material/NavigateNext'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious'
import { Box, IconButton, Slider, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { ChoreographyDoc } from '../api/types'
import { beatCount } from '../domain/timeline'
import { useEditor } from './editorStore'

/** Current step inside the choreography: fast beats, with the slow step they correspond to. */
export function StepScrubber({ choreography }: { choreography: ChoreographyDoc }) {
  const { t } = useTranslation()
  const beat = useEditor((s) => s.beat)
  const setBeat = useEditor((s) => s.setBeat)
  const max = beatCount(choreography)
  const value = Math.min(beat, max)
  const slow = value <= 1 ? value : Math.floor((value + 1) / 2)
  const go = (b: number) => setBeat(Math.max(0, Math.min(max, b)))

  return (
    <Box
      sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: { xs: 'wrap', md: 'nowrap' } }}
    >
      <IconButton size="small" onClick={() => go(0)} aria-label={t('editor.first')}>
        <SkipPreviousIcon fontSize="small" />
      </IconButton>
      <IconButton size="small" onClick={() => go(value - 1)} aria-label={t('editor.previous')}>
        <NavigateBeforeIcon fontSize="small" />
      </IconButton>
      <Slider
        size="small"
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(_, v) => go(v as number)}
        marks={Array.from({ length: choreography.lengthSteps + 1 }, (_, k) => ({
          value: k <= 1 ? k : 2 * k - 1,
        }))}
        sx={{ flex: 1, mx: 1, minWidth: 120 }}
        aria-label={t('editor.step')}
      />
      <IconButton size="small" onClick={() => go(value + 1)} aria-label={t('editor.next')}>
        <NavigateNextIcon fontSize="small" />
      </IconButton>
      <IconButton size="small" onClick={() => go(max)} aria-label={t('editor.last')}>
        <SkipNextIcon fontSize="small" />
      </IconButton>
      <Typography
        variant="caption"
        sx={{
          minWidth: { md: 150 },
          width: { xs: '100%', md: 'auto' },
          textAlign: { xs: 'center', md: 'right' },
        }}
      >
        {value === 0
          ? t('editor.startPositions')
          : t('editor.stepLabel', {
              slow,
              slowTotal: choreography.lengthSteps,
              fast: value,
              fastTotal: max,
            })}
      </Typography>
    </Box>
  )
}
