import { Box, Button, Paper, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { authApi } from '../api/endpoints'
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
    </Box>
  )
}
