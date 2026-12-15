import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { adminApi } from '../../api/endpoints'
import type { AdminProject } from '../../api/types'
import { errorMessage } from '../../app/errors'
import { useApiMutation } from '../../app/hooks'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { HelpLink } from '../../help/HelpLink'

/**
 * Every project of the platform, without content (D89): the admin opens their own and those of
 * others only with an access approved by the owner.
 */
export function AdminProjectsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const projects = useQuery({ queryKey: ['admin-projects'], queryFn: adminApi.projects })
  const [asking, setAsking] = useState<AdminProject | null>(null)
  const [reason, setReason] = useState('')
  const request = useApiMutation(() => adminApi.requestAccess(asking?.id ?? '', reason.trim()), {
    invalidate: [['admin-projects']],
    success: t('admin.projects.requested'),
    onSuccess: () => {
      setAsking(null)
      setReason('')
    },
  })
  const withdraw = useApiMutation((id: string) => adminApi.withdrawAccess(id), {
    invalidate: [['admin-projects'], ['projects']],
  })
  const date = (iso: string) => new Date(iso).toLocaleString(i18n.language)

  const action = (p: AdminProject) => {
    if (p.myRole) {
      return (
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          {p.myRole === 'ADMIN' && p.myRequest && (
            <Button
              size="small"
              onClick={() => p.myRequest && withdraw.mutate(p.myRequest.id)}
              disabled={withdraw.isPending}
            >
              {t('admin.projects.endAccess')}
            </Button>
          )}
          <Button size="small" variant="outlined" onClick={() => navigate(`/projects/${p.id}`)}>
            {t('admin.projects.open')}
          </Button>
        </Box>
      )
    }
    if (p.myRequest?.status === 'PENDING') {
      return (
        <Button
          size="small"
          onClick={() => p.myRequest && withdraw.mutate(p.myRequest.id)}
          disabled={withdraw.isPending}
        >
          {t('admin.projects.withdraw')}
        </Button>
      )
    }
    return (
      <Button size="small" variant="outlined" onClick={() => setAsking(p)}>
        {t('admin.projects.requestAccess')}
      </Button>
    )
  }

  const status = (p: AdminProject) => {
    if (p.myRole === 'ADMIN' && p.myRequest?.expiresAt) {
      return (
        <Chip
          size="small"
          color="success"
          label={t('admin.projects.accessUntil', { date: date(p.myRequest.expiresAt) })}
        />
      )
    }
    if (p.myRole) return <Chip size="small" label={t(`projectRoles.${p.myRole}`)} />
    if (p.myRequest?.status === 'PENDING') {
      return <Chip size="small" color="warning" label={t('admin.projects.pending')} />
    }
    return null
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1100, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Typography variant="h5">{t('admin.projects.title')}</Typography>
        <HelpLink topic="admin" />
      </Box>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('admin.projects.hint')}
      </Typography>
      {projects.isPending && <CenteredSpinner />}
      {projects.isError && <Alert severity="error">{errorMessage(t, projects.error)}</Alert>}
      {projects.isSuccess &&
        (projects.data.length === 0 ? (
          <Alert severity="info">{t('admin.projects.empty')}</Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('admin.projects.name')}</TableCell>
                  <TableCell>{t('admin.projects.owner')}</TableCell>
                  <TableCell>{t('admin.projects.members')}</TableCell>
                  <TableCell>{t('admin.projects.updated')}</TableCell>
                  <TableCell>{t('admin.projects.access')}</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {projects.data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.name}</TableCell>
                    <TableCell>
                      {p.owner.fullName}
                      {p.owner.email && (
                        <Typography variant="caption" color="text.secondary" component="div">
                          {p.owner.email}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{p.members}</TableCell>
                    <TableCell>{date(p.updatedAt)}</TableCell>
                    <TableCell>{status(p)}</TableCell>
                    <TableCell align="right">{action(p)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ))}

      <Dialog open={asking !== null} onClose={() => setAsking(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t('admin.projects.requestTitle', { name: asking?.name })}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {t('admin.projects.requestHint', { name: asking?.owner.fullName })}
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={2}
            label={t('admin.projects.reason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAsking(null)}>{t('common.cancel')}</Button>
          <Button
            variant="contained"
            disabled={reason.trim() === '' || request.isPending}
            onClick={() => request.mutate(undefined)}
          >
            {t('admin.projects.send')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
