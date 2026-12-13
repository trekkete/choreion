import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../../../api/endpoints'
import { CATEGORIES, type ProjectSettings } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  settings: ProjectSettings
  onClose: () => void
}

export function SettingsDialog({ projectId, settings, onClose }: Props) {
  const { t } = useTranslation()
  const [form, setForm] = useState<ProjectSettings>(settings)
  const save = useApiMutation(() => projectApi.updateSettings(projectId, form), {
    invalidate: [
      ['document', projectId],
      ['project', projectId],
    ],
    success: t('project.settings.saved'),
    onSuccess: onClose,
  })
  const number = (
    key: 'fieldWidth' | 'fieldDepth' | 'snapStep' | 'gridSize',
    label: string,
    step: number,
  ) => (
    <TextField
      label={label}
      type="number"
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
      slotProps={{ htmlInput: { step, min: step } }}
    />
  )

  return (
    <Dialog open onClose={onClose}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('project.settings.title')}
        <HelpLink topic="project-settings" />
      </DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" sx={{ mt: 1 }}>
          {t('project.settings.field')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {number('fieldWidth', t('project.settings.fieldWidth'), 0.5)}
          {number('fieldDepth', t('project.settings.fieldDepth'), 0.5)}
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {number('snapStep', t('project.settings.snapStep'), 0.05)}
          {number('gridSize', t('project.settings.gridSize'), 0.5)}
        </Box>
        <FormControlLabel
          control={
            <Switch
              checked={form.gridVisible}
              onChange={(e) => setForm({ ...form, gridVisible: e.target.checked })}
            />
          }
          label={t('project.settings.gridVisible')}
        />
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          {t('project.settings.colors')}
        </Typography>
        {CATEGORIES.map((category) => (
          <Box key={category} sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 1 }}>
            <input
              type="color"
              aria-label={t(`categories.${category}`)}
              value={form.categoryColors[category]}
              onChange={(e) =>
                setForm({
                  ...form,
                  categoryColors: {
                    ...form.categoryColors,
                    [category]: e.target.value.toUpperCase(),
                  },
                })
              }
              style={{ width: 40, height: 32, border: 'none', background: 'none', padding: 0 }}
            />
            <Typography>{t(`categories.${category}`)}</Typography>
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          disabled={save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
