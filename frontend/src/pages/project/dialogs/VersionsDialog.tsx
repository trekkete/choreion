import DeleteIcon from '@mui/icons-material/Delete'
import RestoreIcon from '@mui/icons-material/Restore'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../../../api/endpoints'
import type { Snapshot } from '../../../api/types'
import { errorMessage } from '../../../app/errors'
import { useApiMutation } from '../../../app/hooks'
import { CenteredSpinner } from '../../../components/CenteredSpinner'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  /** Restoring needs the edit lock. */
  editing: boolean
  onClose: () => void
}

export function VersionsDialog({ projectId, editing, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const key = ['snapshots', projectId]
  const snapshots = useQuery({ queryKey: key, queryFn: () => projectApi.snapshots(projectId) })
  const [name, setName] = useState('')
  const [toRestore, setToRestore] = useState<Snapshot | null>(null)
  const create = useApiMutation(() => projectApi.createSnapshot(projectId, name.trim()), {
    invalidate: [key],
    success: t('project.versions.saved'),
    onSuccess: () => setName(''),
  })
  const restore = useApiMutation((id: string) => projectApi.restoreSnapshot(projectId, id), {
    invalidate: [
      ['document', projectId],
      ['project', projectId],
    ],
    success: t('project.versions.restored'),
    onSuccess: () => {
      setToRestore(null)
      onClose()
    },
  })
  const remove = useApiMutation((id: string) => projectApi.deleteSnapshot(projectId, id), {
    invalidate: [key],
  })

  return (
    <Dialog open onClose={onClose}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('project.versions.title')}
        <HelpLink topic="versions" />
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {t('project.versions.hint')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', my: 2 }}>
          <TextField
            label={t('project.versions.name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            margin="none"
          />
          <Button
            variant="contained"
            disabled={!name.trim() || create.isPending}
            onClick={() => create.mutate(undefined)}
            sx={{ whiteSpace: 'nowrap' }}
          >
            {t('project.versions.save')}
          </Button>
        </Box>
        {snapshots.isPending && <CenteredSpinner />}
        {snapshots.isError && <Alert severity="error">{errorMessage(t, snapshots.error)}</Alert>}
        {snapshots.isSuccess && snapshots.data.length === 0 && (
          <Typography color="text.secondary">{t('project.versions.empty')}</Typography>
        )}
        {snapshots.isSuccess && (
          <List dense>
            {snapshots.data.map((s) => (
              <ListItem
                key={s.id}
                secondaryAction={
                  <>
                    <Tooltip
                      title={editing ? t('project.versions.restore') : t('project.needsEditMode')}
                    >
                      <span>
                        <IconButton disabled={!editing} onClick={() => setToRestore(s)}>
                          <RestoreIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                      <IconButton edge="end" onClick={() => remove.mutate(s.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                }
              >
                <ListItemText
                  primary={s.name}
                  secondary={t('project.versions.createdBy', {
                    date: new Date(s.createdAt).toLocaleString(i18n.language),
                    name: s.createdBy ?? '—',
                  })}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
      <ConfirmDialog
        open={toRestore !== null}
        message={t('project.versions.restoreConfirm', { name: toRestore?.name })}
        confirmLabel={t('project.versions.restore')}
        busy={restore.isPending}
        onConfirm={() => toRestore && restore.mutate(toRestore.id)}
        onClose={() => setToRestore(null)}
      />
    </Dialog>
  )
}
