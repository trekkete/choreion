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
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../../api/endpoints'
import {
  MERIT_CLASSES,
  SECTIONS,
  type MeritClass,
  type PieceDoc,
  type PieceRequest,
  type PieceSection,
} from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { meritClassOf, pieceDurationSeconds } from '../../../domain/rules'

interface Props {
  projectId: string
  piece: PieceDoc | null
  onClose: () => void
}

/** Create (piece = null) or edit a piece. Mounted only while open. */
export function PieceDialog({ projectId, piece, onClose }: Props) {
  const { t } = useTranslation()
  const [form, setForm] = useState<PieceRequest>(
    piece
      ? {
          name: piece.name,
          section: piece.section,
          bpm: piece.bpm,
          lengthSteps: piece.lengthSteps,
          meritClassOverride: piece.meritClassOverride,
          flagBearersInvolved: piece.flagBearersInvolved,
        }
      : {
          name: '',
          section: 'BOTH',
          bpm: 120,
          lengthSteps: 16,
          meritClassOverride: null,
          flagBearersInvolved: false,
        },
  )
  const save = useApiMutation(
    () =>
      piece
        ? contentApi.updatePiece(projectId, piece.id, form)
        : contentApi.createPiece(projectId, form),
    { invalidate: [['document', projectId]], onSuccess: onClose },
  )
  const duration = pieceDurationSeconds(form)
  const computed = meritClassOf(duration)
  const valid =
    form.name.trim() !== '' &&
    form.bpm >= 20 &&
    form.bpm <= 400 &&
    Number.isInteger(form.lengthSteps) &&
    form.lengthSteps >= 1

  return (
    <Dialog open onClose={onClose}>
      <DialogTitle>{piece ? t('project.editPiece') : t('project.addPiece')}</DialogTitle>
      <DialogContent>
        <TextField
          label={t('common.name')}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
        <TextField
          select
          label={t('project.section')}
          value={form.section}
          onChange={(e) => setForm({ ...form, section: e.target.value as PieceSection })}
        >
          {SECTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              {t(`sections.${s}`)}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label={t('project.bpm')}
            type="number"
            value={form.bpm}
            onChange={(e) => setForm({ ...form, bpm: Number(e.target.value) })}
            slotProps={{ htmlInput: { min: 20, max: 400 } }}
          />
          <TextField
            label={t('project.pieceSteps')}
            type="number"
            value={form.lengthSteps}
            onChange={(e) => setForm({ ...form, lengthSteps: Number(e.target.value) })}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            helperText={t('project.durationComputed', { seconds: duration.toFixed(2) })}
          />
        </Box>
        <TextField
          select
          label={t('project.meritClass')}
          // The automatic class has an empty value: show its label anyway.
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          value={form.meritClassOverride ?? ''}
          onChange={(e) =>
            setForm({ ...form, meritClassOverride: (e.target.value || null) as MeritClass | null })
          }
        >
          <MenuItem value="">
            {computed
              ? t('project.meritClassAuto', { value: computed })
              : t('project.meritClassInvalid')}
          </MenuItem>
          {MERIT_CLASSES.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </TextField>
        <FormControlLabel
          control={
            <Switch
              checked={form.flagBearersInvolved}
              onChange={(e) => setForm({ ...form, flagBearersInvolved: e.target.checked })}
            />
          }
          label={t('project.flagBearersInvolved')}
        />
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
