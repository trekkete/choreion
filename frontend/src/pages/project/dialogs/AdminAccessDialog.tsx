import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../../../api/endpoints'
import type { AccessRequest } from '../../../api/types'
import { errorMessage } from '../../../app/errors'
import { useApiMutation } from '../../../app/hooks'
import { CenteredSpinner } from '../../../components/CenteredSpinner'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  onClose: () => void
}

/**
 * The owner's view of admin accesses (D89): requests to approve or deny, accesses in progress to
 * revoke, and the log of everything that happened.
 */
export function AdminAccessDialog({ projectId, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const key = ['access-requests', projectId]
  const overview = useQuery({ queryKey: key, queryFn: () => projectApi.accessRequests(projectId) })
  const invalidate = [key, ['project', projectId], ['projects']]
  const approve = useApiMutation((id: string) => projectApi.approveAccess(projectId, id), {
    invalidate,
  })
  const deny = useApiMutation((id: string) => projectApi.denyAccess(projectId, id), { invalidate })
  const revoke = useApiMutation((id: string) => projectApi.revokeAccess(projectId, id), {
    invalidate,
  })
  const date = (iso: string) => new Date(iso).toLocaleString(i18n.language)
  const busy = approve.isPending || deny.isPending || revoke.isPending

  const actions = (r: AccessRequest) => {
    if (r.status === 'PENDING') {
      return (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" onClick={() => deny.mutate(r.id)} disabled={busy}>
            {t('project.adminAccess.deny')}
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => approve.mutate(r.id)}
            disabled={busy}
          >
            {t('project.adminAccess.approve')}
          </Button>
        </Box>
      )
    }
    if (r.active) {
      return (
        <Button size="small" color="error" onClick={() => revoke.mutate(r.id)} disabled={busy}>
          {t('project.adminAccess.revoke')}
        </Button>
      )
    }
    return null
  }

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('project.adminAccess.title')}
        <HelpLink topic="project-settings" />
      </DialogTitle>
      <DialogContent>
        {overview.isPending && <CenteredSpinner />}
        {overview.isError && <Alert severity="error">{errorMessage(t, overview.error)}</Alert>}
        {overview.isSuccess && (
          <>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {t('project.adminAccess.hint', { days: overview.data.approvalDays })}
            </Typography>
            {overview.data.requests.length === 0 ? (
              <Alert severity="info">{t('project.adminAccess.none')}</Alert>
            ) : (
              <List dense>
                {overview.data.requests.map((r) => (
                  <ListItem
                    key={r.id}
                    divider
                    sx={{ gap: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
                  >
                    <ListItemText
                      primary={
                        <>
                          {r.adminName}{' '}
                          <Chip
                            size="small"
                            sx={{ ml: 1 }}
                            color={
                              r.status === 'PENDING' ? 'warning' : r.active ? 'success' : 'default'
                            }
                            label={
                              r.active
                                ? t('project.adminAccess.activeUntil', {
                                    date: date(r.expiresAt ?? ''),
                                  })
                                : t(`project.adminAccess.statuses.${r.status}`)
                            }
                          />
                        </>
                      }
                      secondary={`${date(r.requestedAt)} · ${r.reason}`}
                    />
                    {actions(r)}
                  </ListItem>
                ))}
              </List>
            )}
            {overview.data.log.length > 0 && (
              <>
                <Typography variant="subtitle2" sx={{ mt: 3 }}>
                  {t('project.adminAccess.log')}
                </Typography>
                <List dense aria-label={t('project.adminAccess.log')}>
                  {overview.data.log.map((e, i) => (
                    <ListItem key={i} disableGutters>
                      <ListItemText
                        primary={t(`project.adminAccess.actions.${e.action}`, {
                          name: e.userName ?? '?',
                        })}
                        secondary={date(e.at)}
                      />
                    </ListItem>
                  ))}
                </List>
              </>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  )
}
