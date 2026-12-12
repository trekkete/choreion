import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../../../api/endpoints'
import type { Project } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'

export function RenameDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useTranslation()
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description ?? '')
  const save = useApiMutation(
    () => projectApi.update(project.id, name.trim(), description.trim() || null),
    {
      invalidate: [['project', project.id], ['document', project.id], ['projects']],
      onSuccess: onClose,
    },
  )
  return (
    <Dialog open onClose={onClose}>
      <DialogTitle>{t('project.menu.rename')}</DialogTitle>
      <DialogContent>
        <TextField
          label={t('common.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <TextField
          label={t('common.description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          minRows={2}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          disabled={!name.trim() || save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
