import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage } from '../app/errors'
import { useApiMutation } from '../app/hooks'
import { useAuth } from '../auth/authStore'
import { MIN_PASSWORD_LENGTH } from './ResetPasswordPage'

export function ProfilePage() {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const change = useApiMutation(() => authApi.changePassword(current, next), {
    success: t('auth.passwordChanged'),
    onSuccess: () => {
      setCurrent('')
      setNext('')
      setConfirm('')
    },
  })

  return (
    <Box sx={{ p: 3, maxWidth: 560, width: '100%', mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        {t('auth.profile')}
      </Typography>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1">{user?.fullName}</Typography>
        <Typography variant="body2" color="text.secondary">
          {user?.email} · {user && t(`roles.${user.role}`)}
        </Typography>
      </Paper>
      <Paper
        sx={{ p: 3 }}
        component="form"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          change.mutate(undefined)
        }}
      >
        <Typography variant="h6">{t('auth.changePassword')}</Typography>
        <TextField
          label={t('auth.currentPassword')}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <TextField
          label={t('auth.newPassword')}
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={next.length > 0 && next.length < MIN_PASSWORD_LENGTH}
          helperText={
            next.length > 0 && next.length < MIN_PASSWORD_LENGTH ? t('auth.passwordTooShort') : ' '
          }
        />
        <TextField
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirm.length > 0 && confirm !== next}
          helperText={confirm.length > 0 && confirm !== next ? t('auth.passwordsDiffer') : ' '}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={
            change.isPending || !current || next.length < MIN_PASSWORD_LENGTH || next !== confirm
          }
        >
          {t('common.save')}
        </Button>
      </Paper>
      <DeleteAccount />
    </Box>
  )
}

/** The user deletes their own account (#94): password confirmed, projects they own must go first. */
function DeleteAccount() {
  const { t } = useTranslation()
  const clear = useAuth((s) => s.clear)
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirming, setConfirming] = useState(false)
  const remove = useApiMutation(() => authApi.deleteAccount(password), {
    inlineError: true,
    onSuccess: () => {
      clear()
      navigate('/login', { replace: true })
    },
  })
  return (
    <Paper sx={{ p: 3, mt: 3 }} component="section" aria-label={t('account.deleteTitle')}>
      <Typography variant="h6">{t('account.deleteTitle')}</Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('account.deleteHint')}
      </Typography>
      {remove.isError && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {errorMessage(t, remove.error)}
        </Alert>
      )}
      {!confirming ? (
        <Button color="error" variant="outlined" onClick={() => setConfirming(true)}>
          {t('account.delete')}
        </Button>
      ) : (
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault()
            remove.mutate(undefined)
          }}
        >
          <TextField
            label={t('auth.currentPassword')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
            <Button onClick={() => setConfirming(false)}>{t('common.cancel')}</Button>
            <Button
              type="submit"
              color="error"
              variant="contained"
              disabled={!password || remove.isPending}
            >
              {t('account.deleteConfirm')}
            </Button>
          </Box>
        </Box>
      )}
    </Paper>
  )
}
