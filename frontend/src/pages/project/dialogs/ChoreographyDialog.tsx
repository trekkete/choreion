import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../../api/endpoints'
import type { ChoreographyDoc, Pace, PieceDoc } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import {
  defaultPaces,
  endStep,
  nextFreeStep,
  pieceSlowSteps,
  stepsToPieceEnd,
} from '../../../domain/rules'
import { choreographySeconds } from '../../../domain/tempo'
import { useProjectUi } from '../projectUi'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  piece: PieceDoc
  choreography: ChoreographyDoc | null
  onClose: () => void
}

const PACES: Pace[] = ['SLOW', 'FAST']

export function ChoreographyDialog({ projectId, piece, choreography, onClose }: Props) {
  const { t } = useTranslation()
  const selectChoreography = useProjectUi((s) => s.selectChoreography)
  const defaults = defaultPaces(piece.section)
  const [name, setName] = useState(choreography?.name ?? '')
  const [startStep, setStartStep] = useState(choreography?.startStep ?? nextFreeStep(piece))
  const [typedLength, setTypedLength] = useState(choreography?.lengthSteps ?? 8)
  // "Until the end of the piece": the length follows the start step (an existing choreography
  // that already ends with the piece opens with the option on).
  const pieceEnd = pieceSlowSteps(piece)
  const [untilEnd, setUntilEnd] = useState(
    choreography ? endStep(choreography) === pieceEnd : false,
  )
  const toEnd = stepsToPieceEnd(piece, startStep)
  const lengthSteps = untilEnd ? toEnd : typedLength
  const [windPace, setWindPace] = useState<Pace>(choreography?.windPace ?? defaults.windPace)
  const [percussionPace, setPercussionPace] = useState<Pace>(
    choreography?.percussionPace ?? defaults.percussionPace,
  )
  const [flagBearerPace, setFlagBearerPace] = useState<Pace>(
    choreography?.flagBearerPace ?? defaults.flagBearerPace,
  )

  const [draft, setDraft] = useState(false)
  const save = useApiMutation(
    async () => {
      const body = {
        name: name.trim(),
        startStep,
        lengthSteps,
        windPace,
        percussionPace,
        flagBearerPace,
      }
      if (choreography) {
        await contentApi.updateChoreography(projectId, choreography.id, body)
        return choreography.id
      }
      return (await contentApi.createChoreography(projectId, piece.id, { ...body, draft })).id
    },
    {
      invalidate: [['document', projectId]],
      onSuccess: (id) => {
        selectChoreography(id)
        onClose()
      },
    },
  )
  const valid = name.trim() !== '' && startStep >= 1 && lengthSteps >= 1

  const paceField = (label: string, value: Pace, onChange: (p: Pace) => void) => (
    <TextField
      select
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as Pace)}
    >
      {PACES.map((p) => (
        <MenuItem key={p} value={p}>
          {t(`paces.${p}`)}
        </MenuItem>
      ))}
    </TextField>
  )

  return (
    <Dialog open onClose={onClose}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {choreography ? t('project.editChoreography') : t('project.addChoreography')}
        <HelpLink topic="choreographies" />
      </DialogTitle>
      <DialogContent>
        <TextField
          label={t('common.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label={t('project.startStep')}
            type="number"
            value={startStep}
            onChange={(e) => setStartStep(Number(e.target.value))}
            slotProps={{ htmlInput: { min: 1 } }}
          />
          <TextField
            label={t('project.lengthSteps')}
            type="number"
            value={lengthSteps}
            onChange={(e) => setTypedLength(Number(e.target.value))}
            disabled={untilEnd}
            slotProps={{ htmlInput: { min: 1 } }}
          />
        </Box>
        <FormControlLabel
          control={
            <Switch
              checked={untilEnd}
              disabled={toEnd < 1}
              onChange={(e) => {
                // Turning it off keeps the computed length as a starting point.
                if (!e.target.checked) setTypedLength(Math.max(1, toEnd))
                setUntilEnd(e.target.checked)
              }}
            />
          }
          label={
            toEnd < 1
              ? t('project.untilEndUnavailable', { end: pieceEnd })
              : t('project.untilEnd', { end: pieceEnd })
          }
        />
        <Typography variant="caption" color="text.secondary">
          {t('project.stepsRange', { from: startStep, to: startStep + lengthSteps - 1 })} ·{' '}
          {t('common.seconds', {
            value: choreographySeconds(piece, { startStep, lengthSteps }).toFixed(1),
          })}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
          {paceField(t('project.windPace'), windPace, setWindPace)}
          {paceField(t('project.percussionPace'), percussionPace, setPercussionPace)}
          {piece.flagBearersInvolved &&
            paceField(t('project.flagBearerPace'), flagBearerPace, setFlagBearerPace)}
        </Box>
        {!choreography && (
          <FormControlLabel
            control={<Switch checked={draft} onChange={(e) => setDraft(e.target.checked)} />}
            label={t('project.drafts.createAsDraft')}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          disabled={!valid || save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
