import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../../api/endpoints'
import { CATEGORIES, type Athlete, type AthleteCategory } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  athlete: Athlete | null
  defaultCategory?: AthleteCategory
  onClose: () => void
}

export function AthleteDialog({ projectId, athlete, defaultCategory, onClose }: Props) {
  const { t } = useTranslation()
  const [name, setName] = useState(athlete?.name ?? '')
  const [initial, setInitial] = useState(athlete?.initial ?? '')
  const [category, setCategory] = useState<AthleteCategory>(
    athlete?.category ?? defaultCategory ?? 'WIND',
  )
  const save = useApiMutation(
    () => {
      const body = {
        name: name.trim(),
        initial: initial.trim(),
        category,
        sortOrder: athlete?.sortOrder,
      }
      return athlete
        ? contentApi.updateAthlete(projectId, athlete.id, body)
        : contentApi.createAthlete(projectId, body)
    },
    { invalidate: [['document', projectId]], onSuccess: onClose },
  )
  const valid = name.trim() !== '' && initial.trim().length >= 1 && initial.trim().length <= 2

  return (
    <Dialog open onClose={onClose} maxWidth="xs">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {athlete ? t('project.editAthlete') : t('project.addAthlete')}
        <HelpLink topic="athletes" />
      </DialogTitle>
      <DialogContent>
        <TextField
          label={t('common.name')}
          value={name}
          onChange={(e) => {
            const value = e.target.value
            // Suggest the initial from the first letter while it has not been typed.
            if (!athlete && (initial === '' || initial === name.trim().charAt(0).toUpperCase())) {
              setInitial(value.trim().charAt(0).toUpperCase())
            }
            setName(value)
          }}
          autoFocus
        />
        <TextField
          label={t('project.initial')}
          value={initial}
          onChange={(e) => setInitial(e.target.value.slice(0, 2))}
          helperText={t('project.initialHint')}
          slotProps={{ htmlInput: { maxLength: 2 } }}
        />
        <TextField
          select
          label={t('project.category')}
          value={category}
          onChange={(e) => setCategory(e.target.value as AthleteCategory)}
        >
          {CATEGORIES.map((c) => (
            <MenuItem key={c} value={c}>
              {t(`categories.${c}`)}
            </MenuItem>
          ))}
        </TextField>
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
