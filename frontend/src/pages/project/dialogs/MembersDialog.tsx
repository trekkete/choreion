import DeleteIcon from '@mui/icons-material/Delete'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import { MEMBER_ROLES, type Athlete, type Member, type MemberRole } from '../../../api/types'
import { errorMessage } from '../../../app/errors'
import { useApiMutation } from '../../../app/hooks'
import { CenteredSpinner } from '../../../components/CenteredSpinner'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { HelpLink } from '../../../help/HelpLink'
import { InvitationsSection } from './InvitationsSection'

interface Props {
  projectId: string
  athletes: Athlete[]
  /** The owner adds and removes people and changes their role (#91). */
  owner: boolean
  onClose: () => void
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** People of the project (owner, editors, athletes) and their athlete mapping. */
export function MembersDialog({ projectId, athletes, owner, onClose }: Props) {
  const { t } = useTranslation()
  const membersKey = ['members', projectId]
  const members = useQuery({ queryKey: membersKey, queryFn: () => projectApi.members(projectId) })
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('ATHLETE')
  const [toRemove, setToRemove] = useState<Member | null>(null)

  const map = useApiMutation(
    ({ userId, athleteId }: { userId: string; athleteId: string | null }) =>
      athleteId
        ? projectApi.mapAthlete(projectId, userId, athleteId)
        : projectApi.unmapAthlete(projectId, userId),
    { invalidate: [membersKey] },
  )
  const add = useApiMutation(() => projectApi.addMember(projectId, email.trim(), role), {
    invalidate: [membersKey],
    onSuccess: () => setEmail(''),
  })
  const changeRole = useApiMutation(
    ({ userId, newRole }: { userId: string; newRole: MemberRole }) =>
      projectApi.setMemberRole(projectId, userId, newRole),
    { invalidate: [membersKey] },
  )
  const remove = useApiMutation((userId: string) => projectApi.removeMember(projectId, userId), {
    invalidate: [membersKey],
    onSuccess: () => setToRemove(null),
  })

  const sortedAthletes = [...athletes].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  )

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('project.members.title')}
        <HelpLink topic="project-settings" />
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {t(owner ? 'project.members.hintOwner' : 'project.members.hint')}
        </Typography>
        {members.isPending && <CenteredSpinner />}
        {members.isError && <Alert severity="error">{errorMessage(t, members.error)}</Alert>}
        {members.isSuccess && (
          <List dense>
            {members.data.map((member) => {
              const isOwner = member.role === 'OWNER'
              const removable = owner && !isOwner
              return (
                <ListItem
                  key={member.userId}
                  secondaryAction={
                    removable && (
                      <Tooltip title={t('common.remove')}>
                        <IconButton edge="end" onClick={() => setToRemove(member)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )
                  }
                  sx={{ gap: 2, pr: owner ? 7 : 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
                >
                  <ListItemText
                    primary={member.fullName}
                    secondary={member.email}
                    sx={{ flex: '1 1 35%', minWidth: 0 }}
                  />
                  {owner && !isOwner ? (
                    <TextField
                      select
                      size="small"
                      label={t('project.members.role')}
                      value={member.role}
                      onChange={(e) =>
                        changeRole.mutate({
                          userId: member.userId,
                          newRole: e.target.value as MemberRole,
                        })
                      }
                      sx={{ width: 140, flexShrink: 0 }}
                      margin="none"
                    >
                      {MEMBER_ROLES.map((r) => (
                        <MenuItem key={r} value={r}>
                          {t(`projectRoles.${r}`)}
                        </MenuItem>
                      ))}
                    </TextField>
                  ) : (
                    <Box sx={{ width: owner ? 140 : 'auto', flexShrink: 0 }}>
                      <Chip
                        size="small"
                        label={t(`projectRoles.${member.role}`)}
                        color={isOwner ? 'primary' : 'default'}
                        variant="outlined"
                      />
                    </Box>
                  )}
                  <TextField
                    select
                    size="small"
                    label={t('project.members.athlete')}
                    value={member.athleteId ?? ''}
                    onChange={(e) =>
                      map.mutate({ userId: member.userId, athleteId: e.target.value || null })
                    }
                    sx={{ flex: '1 1 35%', minWidth: 180 }}
                    margin="none"
                  >
                    <MenuItem value="">{t('project.members.noAthlete')}</MenuItem>
                    {sortedAthletes.map((a) => (
                      <MenuItem key={a.id} value={a.id}>
                        {a.initial} · {a.name} ({t(`categories.${a.category}`)})
                      </MenuItem>
                    ))}
                  </TextField>
                </ListItem>
              )
            })}
          </List>
        )}
        {owner && (
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault()
              if (EMAIL.test(email.trim())) add.mutate(undefined)
            }}
            sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mt: 2, flexWrap: 'wrap' }}
          >
            <TextField
              sx={{ flex: '1 1 260px' }}
              type="email"
              label={t('project.members.addEmail')}
              helperText={t('project.members.addHint')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              margin="none"
            />
            <TextField
              select
              label={t('project.members.role')}
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              sx={{ width: 140 }}
              margin="none"
            >
              {MEMBER_ROLES.map((r) => (
                <MenuItem key={r} value={r}>
                  {t(`projectRoles.${r}`)}
                </MenuItem>
              ))}
            </TextField>
            <Button
              type="submit"
              variant="contained"
              sx={{ mt: 1 }}
              disabled={!EMAIL.test(email.trim()) || add.isPending}
            >
              {t('common.add')}
            </Button>
          </Box>
        )}
        {members.isSuccess && (
          <InvitationsSection
            projectId={projectId}
            athletes={athletes}
            members={members.data}
            owner={owner}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
      <ConfirmDialog
        open={toRemove !== null}
        message={t('project.members.removeConfirm', { name: toRemove?.fullName })}
        destructive
        confirmLabel={t('common.remove')}
        busy={remove.isPending}
        onConfirm={() => toRemove && remove.mutate(toRemove.userId)}
        onClose={() => setToRemove(null)}
      />
    </Dialog>
  )
}
