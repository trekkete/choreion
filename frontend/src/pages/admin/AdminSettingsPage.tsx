import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Paper,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminApi } from '../../api/endpoints'
import type { AppSettings, AppSettingsValues } from '../../api/types'
import { useApiMutation } from '../../app/hooks'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { HelpLink } from '../../help/HelpLink'

type Key = keyof AppSettingsValues
type Field =
  | { key: Key; type: 'url' }
  | { key: Key; type: 'boolean' }
  | { key: Key; type: 'number'; min: number; max: number }

/** Fields by section; ranges as validated by the backend (AppSettingsDto). */
const SECTIONS: Array<{ id: string; fields: Field[] }> = [
  { id: 'registration', fields: [{ key: 'registrationEnabled', type: 'boolean' }] },
  {
    id: 'addresses',
    fields: [
      { key: 'publicUrl', type: 'url' },
      { key: 'guideUrl', type: 'url' },
    ],
  },
  {
    id: 'sessions',
    fields: [
      { key: 'sessionMinutes', type: 'number', min: 15, max: 43200 },
      { key: 'lockTtlSeconds', type: 'number', min: 30, max: 3600 },
    ],
  },
  {
    id: 'security',
    fields: [
      { key: 'passwordResetMinutes', type: 'number', min: 10, max: 10080 },
      { key: 'loginFailuresPerEmail', type: 'number', min: 3, max: 100 },
      { key: 'loginFailuresPerClient', type: 'number', min: 5, max: 1000 },
      { key: 'resetRequestsPerEmail', type: 'number', min: 1, max: 20 },
      { key: 'adminAccessDays', type: 'number', min: 1, max: 90 },
      { key: 'inviteDays', type: 'number', min: 1, max: 90 },
    ],
  },
  { id: 'audio', fields: [{ key: 'audioMaxMb', type: 'number', min: 1, max: 45 }] },
  {
    id: 'licenses',
    fields: [
      { key: 'trialDays', type: 'number', min: 1, max: 365 },
      { key: 'silverMaxProjects', type: 'number', min: 1, max: 100 },
    ],
  },
]
const HINTS: Partial<Record<Key, string>> = {
  publicUrl: 'publicUrlHint',
  guideUrl: 'guideUrlHint',
  sessionMinutes: 'sessionMinutesHint',
  lockTtlSeconds: 'lockTtlSecondsHint',
  silverMaxProjects: 'silverMaxProjectsHint',
  adminAccessDays: 'adminAccessDaysHint',
  inviteDays: 'inviteDaysHint',
  registrationEnabled: 'registrationEnabledHint',
}
const URL_PATTERN = /^https?:\/\/\S+$/

/** Application configuration (#51): values in the database, applied without restarting. */
export function AdminSettingsPage() {
  const settings = useQuery({ queryKey: ['app-settings'], queryFn: () => adminApi.settings() })
  if (settings.isPending) return <CenteredSpinner />
  if (!settings.data) return null
  return <SettingsForm key={settings.dataUpdatedAt} initial={settings.data} />
}

function SettingsForm({ initial }: { initial: AppSettings }) {
  const { t, i18n } = useTranslation()
  const fields = SECTIONS.flatMap((s) => s.fields)
  const [values, setValues] = useState<Record<Key, string>>(
    () =>
      Object.fromEntries(
        fields.map((f) => [
          f.key,
          initial.stored[f.key] == null ? '' : String(initial.stored[f.key]),
        ]),
      ) as Record<Key, string>,
  )
  const set = (key: Key, value: string) => setValues((v) => ({ ...v, [key]: value }))

  const errorOf = (f: Field): string | null => {
    const raw = values[f.key].trim()
    if (raw === '' || f.type === 'boolean') return null
    if (f.type === 'url') return URL_PATTERN.test(raw) ? null : t('admin.settings.invalidUrl')
    const n = Number(raw)
    return Number.isInteger(n) && n >= f.min && n <= f.max
      ? null
      : t('admin.settings.range', { min: f.min, max: f.max })
  }
  const valid = fields.every((f) => errorOf(f) === null)

  const save = useApiMutation(
    () =>
      adminApi.saveSettings(
        Object.fromEntries(
          fields.map((f) => {
            const raw = values[f.key].trim()
            if (raw === '') return [f.key, null]
            if (f.type === 'boolean') return [f.key, raw === 'true']
            return [f.key, f.type === 'number' ? Number(raw) : raw]
          }),
        ) as unknown as AppSettingsValues,
      ),
    {
      invalidate: [['app-settings'], ['system-info'], ['licenseSettings']],
      success: t('admin.settings.saved'),
    },
  )

  const defaultLabel = (key: Key) => {
    const value = initial.defaults[key]
    return t('admin.settings.default', {
      value: value == null ? t('admin.settings.none') : String(value),
    })
  }

  return (
    <Box sx={{ p: 3, maxWidth: 760, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Typography variant="h5">{t('admin.settings.title')}</Typography>
        <HelpLink topic="admin" />
      </Box>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('admin.settings.hint')}
      </Typography>
      {SECTIONS.map((section) => (
        <Paper
          key={section.id}
          sx={{ p: 3, mb: 2 }}
          component="section"
          aria-label={t(`admin.settings.${section.id}`)}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 1 }}>
            {t(`admin.settings.${section.id}`)}
          </Typography>
          {section.fields.map((f) => {
            const error = errorOf(f)
            const hint = HINTS[f.key]
            if (f.type === 'boolean') {
              const on =
                values[f.key] === '' ? initial.defaults[f.key] === true : values[f.key] === 'true'
              return (
                <Box key={f.key}>
                  <FormControlLabel
                    control={
                      <Switch checked={on} onChange={(e) => set(f.key, String(e.target.checked))} />
                    }
                    label={t(`admin.settings.${f.key}`)}
                  />
                  {hint && (
                    <Typography variant="body2" color="text.secondary">
                      {t(`admin.settings.${hint}`)}
                    </Typography>
                  )}
                </Box>
              )
            }
            return (
              <Box key={f.key} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <TextField
                  label={t(`admin.settings.${f.key}`)}
                  value={values[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={
                    initial.defaults[f.key] == null ? '' : String(initial.defaults[f.key])
                  }
                  slotProps={{
                    inputLabel: { shrink: true },
                    htmlInput:
                      'min' in f
                        ? { inputMode: 'numeric', min: f.min, max: f.max }
                        : { inputMode: 'url' },
                  }}
                  error={error !== null}
                  helperText={
                    error ??
                    [hint ? t(`admin.settings.${hint}`) : null, defaultLabel(f.key)]
                      .filter(Boolean)
                      .join(' ')
                  }
                />
                {f.key === 'publicUrl' && (
                  <Button
                    variant="outlined"
                    sx={{ mt: 1.25, whiteSpace: 'nowrap', flexShrink: 0 }}
                    onClick={() => set('publicUrl', window.location.origin)}
                  >
                    {t('admin.settings.useCurrent')}
                  </Button>
                )}
              </Box>
            )
          })}
        </Paper>
      ))}
      <Alert severity="info" sx={{ mb: 2 }}>
        {t('admin.settings.envOnly')}
      </Alert>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button
          variant="contained"
          disabled={!valid || save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
        {initial.updatedAt && (
          <Typography variant="caption" color="text.secondary">
            {t('admin.settings.updated', {
              date: new Date(initial.updatedAt).toLocaleString(i18n.language),
            })}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
