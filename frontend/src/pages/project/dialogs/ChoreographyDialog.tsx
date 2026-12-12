import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../../api/endpoints'
import type { ChoreographyDoc, Pace, PieceDoc } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { choreographySeconds, defaultPaces, nextFreeStep } from '../../../domain/rules'
import { useProjectUi } from '../projectUi'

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
  const [lengthSteps, setLengthSteps] = useState(choreography?.lengthSteps ?? 8)
  const [windPace, setWindPace] = useState<Pace>(choreography?.windPace ?? defaults.windPace)
  const [percussionPace, setPercussionPace] = useState<Pace>(
    choreography?.percussionPace ?? defaults.percussionPace,
  )
  const [flagBearerPace, setFlagBearerPace] = useState<Pace>(
    choreography?.flagBearerPace ?? defaults.flagBearerPace,
  )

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
      return (await contentApi.createChoreography(projectId, piece.id, body)).id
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
      <DialogTitle>
        {choreography ? t('project.editChoreography') : t('project.addChoreography')}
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
            onChange={(e) => setLengthSteps(Number(e.target.value))}
            slotProps={{ htmlInput: { min: 1 } }}
          />
        </Box>
        <Typography variant="caption" color="text.secondary">
          {t('project.stepsRange', { from: startStep, to: startStep + lengthSteps - 1 })} ·{' '}
          {t('common.seconds', { value: choreographySeconds(lengthSteps, piece.bpm).toFixed(1) })}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
          {paceField(t('project.windPace'), windPace, setWindPace)}
          {paceField(t('project.percussionPace'), percussionPace, setPercussionPace)}
          {piece.flagBearersInvolved &&
            paceField(t('project.flagBearerPace'), flagBearerPace, setFlagBearerPace)}
        </Box>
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
