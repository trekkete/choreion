import AutoModeIcon from '@mui/icons-material/AutoMode'
import UndoIcon from '@mui/icons-material/Undo'
import { Button, IconButton, Tooltip, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { Athlete } from '../api/types'
import { completeAssignment } from '../domain/formations'
import type { Point } from '../domain/geometry'
import { currentOfPlacing, useEditor } from './editorStore'

interface Props {
  athletes: Athlete[]
  /** Start of each athlete in the choreography, for the automatic part. */
  startOf: (id: string) => Point | null
}

/**
 * Placing a formation by hand (#116): who is asked now, undo the last choice, let the program place
 * the rest, or cancel.
 */
export function FormationPlacingBar({ athletes, startOf }: Props) {
  const { t } = useTranslation()
  const placing = useEditor((s) => s.placing)
  const setPlacing = useEditor((s) => s.setPlacing)
  if (!placing) return null
  const current = currentOfPlacing(placing)
  const athlete = athletes.find((a) => a.id === current)
  const done = Object.keys(placing.assigned).length

  const undoLast = () => {
    const last = [...placing.order].reverse().find((id) => placing.assigned[id] !== undefined)
    if (!last) return
    const assigned = { ...placing.assigned }
    delete assigned[last]
    setPlacing({ ...placing, assigned })
  }

  const autoRest = () => {
    const starts = placing.order.map((id) => startOf(id) ?? { x: 0, y: 0 })
    const result = completeAssignment(
      starts,
      placing.targets,
      placing.order.map((id) => placing.assigned[id] ?? null),
    )
    setPlacing({
      ...placing,
      assigned: Object.fromEntries(placing.order.map((id, i) => [id, result[i]])),
    })
  }

  return (
    <>
      <Typography variant="body2" color="secondary" sx={{ fontWeight: 500 }}>
        {t('editor.placing.ask', {
          name: athlete ? `${athlete.initial} · ${athlete.name}` : '?',
          n: done + 1,
          total: placing.order.length,
        })}
      </Typography>
      <Tooltip title={t('editor.placing.undo')}>
        <span>
          <IconButton
            size="small"
            disabled={done === 0}
            onClick={undoLast}
            aria-label={t('editor.placing.undo')}
          >
            <UndoIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Button size="small" startIcon={<AutoModeIcon />} onClick={autoRest}>
        {t('editor.placing.autoRest')}
      </Button>
      <Button size="small" onClick={() => setPlacing(null)}>
        {t('common.cancel')}
      </Button>
    </>
  )
}
