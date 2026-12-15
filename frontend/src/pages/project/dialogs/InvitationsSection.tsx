import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import LinkIcon from '@mui/icons-material/Link'
import LinkOffIcon from '@mui/icons-material/LinkOff'
import {
  Alert,
  Box,
  Button,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../../../api/endpoints'
import type { Athlete, Member, MemberRole } from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { notify } from '../../../components/notifyStore'

interface Props {
  projectId: string
  athletes: Athlete[]
  members: Member[]
  owner: boolean
}

/**
 * Invitation links (#93): one per athlete not yet linked to anyone (owner and editors), or for an
 * editor (owner). The link is shown only once, when created; active links can be revoked.
 */
export function InvitationsSection({ projectId, athletes, members, owner }: Props) {
  const { t, i18n } = useTranslation()
  const key = ['invitations', projectId]
  const invitations = useQuery({ queryKey: key, queryFn: () => projectApi.invitations(projectId) })
  const [athleteId, setAthleteId] = useState('')
  const [created, setCreated] = useState<{ link: string; label: string } | null>(null)

  const create = useApiMutation(
    ({ role, athlete }: { role: MemberRole; athlete: Athlete | null }) =>
      projectApi.createInvitation(projectId, role, athlete?.id ?? null),
    {
      invalidate: [key],
      onSuccess: (result) => {
        setCreated({
          link: result.link,
          label: result.invitation.athleteName ?? t('project.invitations.editorLink'),
        })
        setAthleteId('')
      },
    },
  )
  const revoke = useApiMutation((id: string) => projectApi.revokeInvitation(projectId, id), {
    invalidate: [key],
  })

  const linked = new Set(members.map((m) => m.athleteId).filter(Boolean))
  const free = [...athletes]
    .filter((a) => !linked.has(a.id))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
  const active = (invitations.data ?? []).filter((i) => i.status === 'ACTIVE')
  const date = (iso: string) => new Date(iso).toLocaleDateString(i18n.language)

  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link)
      notify(t('project.invitations.copied'), 'success')
    } catch {
      notify(t('project.invitations.copyFailed'), 'warning')
    }
  }

  return (
    <Box component="section" aria-label={t('project.invitations.title')} sx={{ mt: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
        {t('project.invitations.title')}
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('project.invitations.hint')}
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mt: 1 }}>
        <TextField
          select
          size="small"
          label={t('project.invitations.athlete')}
          value={athleteId}
          onChange={(e) => setAthleteId(e.target.value)}
          sx={{ flex: '1 1 240px' }}
          margin="none"
          disabled={free.length === 0}
          helperText={free.length === 0 ? t('project.invitations.allLinked') : ' '}
        >
          {free.map((a) => (
            <MenuItem key={a.id} value={a.id}>
              {a.initial} · {a.name} ({t(`categories.${a.category}`)})
            </MenuItem>
          ))}
        </TextField>
        <Button
          startIcon={<LinkIcon />}
          disabled={!athleteId || create.isPending}
          onClick={() =>
            create.mutate({
              role: 'ATHLETE',
              athlete: free.find((a) => a.id === athleteId) ?? null,
            })
          }
          sx={{ mb: 2.5 }}
        >
          {t('project.invitations.createAthlete')}
        </Button>
        {owner && (
          <Button
            startIcon={<LinkIcon />}
            disabled={create.isPending}
            onClick={() => create.mutate({ role: 'EDITOR', athlete: null })}
            sx={{ mb: 2.5 }}
          >
            {t('project.invitations.createEditor')}
          </Button>
        )}
      </Box>

      {created && (
        <Alert
          severity="success"
          onClose={() => setCreated(null)}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<ContentCopyIcon />}
              onClick={() => void copy(created.link)}
            >
              {t('project.invitations.copy')}
            </Button>
          }
          sx={{ mb: 1, '& .MuiAlert-message': { minWidth: 0 } }}
        >
          {t('project.invitations.created', { label: created.label })}
          <Box
            component="code"
            sx={{ display: 'block', mt: 0.5, wordBreak: 'break-all', fontSize: 13 }}
          >
            {created.link}
          </Box>
        </Alert>
      )}

      {active.length > 0 && (
        <List dense aria-label={t('project.invitations.active')}>
          {active.map((i) => {
            const canRevoke = owner || i.role === 'ATHLETE'
            return (
              <ListItem
                key={i.id}
                disableGutters
                secondaryAction={
                  canRevoke && (
                    <Tooltip title={t('project.invitations.revoke')}>
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label={t('project.invitations.revoke')}
                        onClick={() => revoke.mutate(i.id)}
                        disabled={revoke.isPending}
                      >
                        <LinkOffIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )
                }
              >
                <ListItemText
                  primary={i.athleteName ?? t('project.invitations.editorLink')}
                  secondary={t('project.invitations.expires', {
                    date: date(i.expiresAt),
                    by: i.createdBy ?? '?',
                  })}
                />
              </ListItem>
            )
          })}
        </List>
      )}
    </Box>
  )
}
