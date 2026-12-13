import DeleteIcon from '@mui/icons-material/Delete'
import {
  Alert,
  Autocomplete,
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
import { adminApi, projectApi } from '../../../api/endpoints'
import type { Athlete, Member, User } from '../../../api/types'
import { errorMessage } from '../../../app/errors'
import { useApiMutation } from '../../../app/hooks'
import { CenteredSpinner } from '../../../components/CenteredSpinner'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  athletes: Athlete[]
  admin: boolean
  onClose: () => void
}

/** Project members and their athlete mapping. Admins also assign/remove users. */
export function MembersDialog({ projectId, athletes, admin, onClose }: Props) {
  const { t } = useTranslation()
  const membersKey = ['members', projectId]
  const members = useQuery({ queryKey: membersKey, queryFn: () => projectApi.members(projectId) })
  const users = useQuery({ queryKey: ['users'], queryFn: adminApi.users, enabled: admin })
  const [toAdd, setToAdd] = useState<User | null>(null)
  const [toRemove, setToRemove] = useState<Member | null>(null)

  const map = useApiMutation(
    ({ userId, athleteId }: { userId: string; athleteId: string | null }) =>
      athleteId
        ? projectApi.mapAthlete(projectId, userId, athleteId)
        : projectApi.unmapAthlete(projectId, userId),
    { invalidate: [membersKey] },
  )
  const add = useApiMutation((userId: string) => projectApi.addMember(projectId, userId), {
    invalidate: [membersKey],
    onSuccess: () => setToAdd(null),
  })
  const remove = useApiMutation((userId: string) => projectApi.removeMember(projectId, userId), {
    invalidate: [membersKey],
    onSuccess: () => setToRemove(null),
  })

  const memberIds = new Set(members.data?.map((m) => m.userId))
  const candidates = (users.data ?? []).filter((u) => !memberIds.has(u.id))
  const sortedAthletes = [...athletes].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  )

  return (
    <Dialog open onClose={onClose} maxWidth="md">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('project.members.title')}
        <HelpLink topic="project-settings" />
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {t('project.members.hint')}
        </Typography>
        {members.isPending && <CenteredSpinner />}
        {members.isError && <Alert severity="error">{errorMessage(t, members.error)}</Alert>}
        {members.isSuccess && (
          <List dense>
            {members.data.map((member) => (
              <ListItem
                key={member.userId}
                secondaryAction={
                  admin && (
                    <Tooltip title={t('common.remove')}>
                      <IconButton edge="end" onClick={() => setToRemove(member)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )
                }
                sx={{ gap: 2, pr: admin ? 7 : 2 }}
              >
                <ListItemText
                  primary={member.fullName}
                  secondary={member.email}
                  sx={{ flex: '1 1 40%', minWidth: 0 }}
                />
                <Chip size="small" label={t(`roles.${member.role}`)} variant="outlined" />
                <TextField
                  select
                  size="small"
                  label={t('project.members.athlete')}
                  value={member.athleteId ?? ''}
                  onChange={(e) =>
                    map.mutate({ userId: member.userId, athleteId: e.target.value || null })
                  }
                  sx={{ flex: '1 1 40%', minWidth: 180 }}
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
            ))}
          </List>
        )}
        {admin && (
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 2 }}>
            <Autocomplete
              sx={{ flex: 1 }}
              options={candidates}
              value={toAdd}
              onChange={(_, value) => setToAdd(value)}
              getOptionLabel={(u) => `${u.fullName} <${u.email}>`}
              renderInput={(params) => (
                <TextField {...params} label={t('project.members.addMember')} margin="none" />
              )}
            />
            <Button
              variant="contained"
              disabled={!toAdd || add.isPending}
              onClick={() => toAdd && add.mutate(toAdd.id)}
            >
              {t('common.add')}
            </Button>
          </Box>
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
