import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import KeyIcon from '@mui/icons-material/Key'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminApi } from '../../api/endpoints'
import { ROLES, type Role, type User } from '../../api/types'
import { errorMessage } from '../../app/errors'
import { useApiMutation } from '../../app/hooks'
import { useAuth } from '../../auth/authStore'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { MIN_PASSWORD_LENGTH } from '../ResetPasswordPage'
import { HelpLink } from '../../help/HelpLink'

interface Form {
  email: string
  fullName: string
  role: Role
  enabled: boolean
  password: string
}

const EMPTY: Form = { email: '', fullName: '', role: 'USER', enabled: true, password: '' }

export function AdminUsersPage() {
  const { t } = useTranslation()
  const me = useAuth((s) => s.user)
  const users = useQuery({ queryKey: ['users'], queryFn: adminApi.users })
  const [editing, setEditing] = useState<User | 'new' | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [passwordFor, setPasswordFor] = useState<User | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [toDelete, setToDelete] = useState<User | null>(null)

  const save = useApiMutation(
    () =>
      editing === 'new'
        ? adminApi.createUser({
            email: form.email,
            fullName: form.fullName,
            role: form.role,
            password: form.password,
          })
        : adminApi.updateUser((editing as User).id, {
            email: form.email,
            fullName: form.fullName,
            role: form.role,
            enabled: form.enabled,
          }),
    { invalidate: [['users']], success: t('admin.users.saved'), onSuccess: () => setEditing(null) },
  )
  const setPassword = useApiMutation(() => adminApi.setPassword(passwordFor!.id, newPassword), {
    success: t('admin.users.passwordSet'),
    onSuccess: () => setPasswordFor(null),
  })
  const remove = useApiMutation((id: string) => adminApi.deleteUser(id), {
    invalidate: [['users']],
    onSuccess: () => setToDelete(null),
  })

  const open = (user: User | 'new') => {
    setForm(user === 'new' ? EMPTY : { ...user, password: '' })
    setEditing(user)
  }
  const isNew = editing === 'new'
  const valid =
    form.email.includes('@') &&
    form.fullName.trim() !== '' &&
    (!isNew || form.password.length >= MIN_PASSWORD_LENGTH)

  return (
    <Box sx={{ p: 3, maxWidth: 1100, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">{t('admin.users.title')}</Typography>
        <HelpLink topic="admin" />
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => open('new')}>
          {t('admin.users.create')}
        </Button>
      </Box>
      {users.isPending && <CenteredSpinner />}
      {users.isError && <Alert severity="error">{errorMessage(t, users.error)}</Alert>}
      {users.isSuccess && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('admin.users.fullName')}</TableCell>
                <TableCell>{t('common.email')}</TableCell>
                <TableCell>{t('admin.users.role')}</TableCell>
                <TableCell />
                <TableCell align="right">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.data.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>{user.fullName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{t(`roles.${user.role}`)}</TableCell>
                  <TableCell>
                    {!user.enabled && <Chip size="small" label={t('admin.users.disabled')} />}
                    {!user.emailVerified && (
                      <Chip size="small" color="warning" label={t('admin.users.unverified')} />
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Tooltip title={t('common.edit')}>
                      <IconButton size="small" onClick={() => open(user)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('admin.users.setPassword')}>
                      <IconButton
                        size="small"
                        onClick={() => {
                          setNewPassword('')
                          setPasswordFor(user)
                        }}
                      >
                        <KeyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                      <span>
                        <IconButton
                          size="small"
                          disabled={user.id === me?.id}
                          onClick={() => setToDelete(user)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={editing !== null} onClose={() => setEditing(null)}>
        <DialogTitle>{isNew ? t('admin.users.create') : t('admin.users.edit')}</DialogTitle>
        <DialogContent>
          <TextField
            label={t('admin.users.fullName')}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            autoFocus
          />
          <TextField
            label={t('common.email')}
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            select
            label={t('admin.users.role')}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
          >
            {ROLES.map((role) => (
              <MenuItem key={role} value={role}>
                {t(`roles.${role}`)}
              </MenuItem>
            ))}
          </TextField>
          {isNew ? (
            <TextField
              label={t('common.password')}
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              helperText={t('auth.passwordTooShort')}
            />
          ) : (
            <FormControlLabel
              control={
                <Switch
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                />
              }
              label={t('admin.users.enabled')}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
          <Button
            variant="contained"
            disabled={!valid || save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={passwordFor !== null} onClose={() => setPasswordFor(null)} maxWidth="xs">
        <DialogTitle>
          {t('admin.users.setPassword')}: {passwordFor?.fullName}
        </DialogTitle>
        <DialogContent>
          <TextField
            label={t('auth.newPassword')}
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            helperText={t('auth.passwordTooShort')}
            autoFocus
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordFor(null)}>{t('common.cancel')}</Button>
          <Button
            variant="contained"
            disabled={newPassword.length < MIN_PASSWORD_LENGTH || setPassword.isPending}
            onClick={() => setPassword.mutate(undefined)}
          >
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        message={t('admin.users.deleteConfirm', { name: toDelete?.fullName })}
        destructive
        confirmLabel={t('common.delete')}
        busy={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </Box>
  )
}
