import AddIcon from '@mui/icons-material/Add'
import BlockIcon from '@mui/icons-material/Block'
import EditIcon from '@mui/icons-material/Edit'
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
import { HelpLink } from '../../help/HelpLink'
import { adminApi } from '../../api/endpoints'
import {
  LICENSE_PLANS,
  type License,
  type LicensePlan,
  type LicenseRequest,
  type LicenseStatus,
} from '../../api/types'
import { errorMessage } from '../../app/errors'
import { useApiMutation } from '../../app/hooks'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { ConfirmDialog } from '../../components/ConfirmDialog'

interface Form {
  userId: string
  plan: LicensePlan
  /** yyyy-mm-dd, local dates */
  startsAt: string
  endsAt: string
  maxProjects: string
  note: string
}

const STATUS_COLOR: Record<LicenseStatus, 'success' | 'info' | 'default' | 'error'> = {
  ACTIVE: 'success',
  SCHEDULED: 'info',
  EXPIRED: 'default',
  REVOKED: 'error',
}

const toDateInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
/** Local midnight of a yyyy-mm-dd date, as an ISO instant. */
const fromDateInput = (value: string) =>
  value ? new Date(`${value}T00:00:00`).toISOString() : null

/** Licenses (#42, D76): list, manual assignment to existing accounts, edit and revoke. */
export function AdminLicensesPage() {
  const { t, i18n } = useTranslation()
  const [activeOnly, setActiveOnly] = useState(true)
  const licenses = useQuery({
    queryKey: ['licenses', activeOnly],
    queryFn: () => adminApi.licenses(activeOnly),
  })
  const settings = useQuery({ queryKey: ['licenseSettings'], queryFn: adminApi.licenseSettings })
  const users = useQuery({ queryKey: ['users'], queryFn: adminApi.users })
  const [editing, setEditing] = useState<License | 'new' | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [toRevoke, setToRevoke] = useState<License | null>(null)

  const request = (f: Form): LicenseRequest => ({
    plan: f.plan,
    startsAt: fromDateInput(f.startsAt),
    endsAt: fromDateInput(f.endsAt),
    maxProjects: f.plan === 'GOLD' || f.maxProjects === '' ? null : Number(f.maxProjects),
    note: f.note.trim() || null,
  })
  const save = useApiMutation(
    () =>
      editing === 'new'
        ? adminApi.createLicense(form!.userId, request(form!))
        : adminApi.updateLicense((editing as License).id, request(form!)),
    {
      invalidate: [['licenses']],
      success: t('admin.licenses.saved'),
      onSuccess: () => setEditing(null),
    },
  )
  const revoke = useApiMutation((id: string) => adminApi.revokeLicense(id), {
    invalidate: [['licenses']],
    success: t('admin.licenses.revoked'),
    onSuccess: () => setToRevoke(null),
  })

  const open = (license: License | 'new') => {
    setForm(
      license === 'new'
        ? {
            userId: '',
            plan: 'TRIAL',
            startsAt: toDateInput(new Date().toISOString()),
            endsAt: '',
            maxProjects: '',
            note: '',
          }
        : {
            userId: license.userId,
            plan: license.plan,
            startsAt: toDateInput(license.startsAt),
            endsAt: toDateInput(license.endsAt),
            maxProjects: license.maxProjectsOverride?.toString() ?? '',
            note: license.note ?? '',
          },
    )
    setEditing(license)
  }
  const date = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language) : t('admin.licenses.noEnd')
  const limit = (l: License) =>
    l.maxProjects === null ? t('admin.licenses.unlimited') : String(l.maxProjects)
  const defaultLimit = settings.data?.silverMaxProjects ?? 1

  return (
    <Box sx={{ p: 3, maxWidth: 1200, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h5">{t('admin.licenses.title')}</Typography>
          <HelpLink topic="admin" />
        </Box>
        <FormControlLabel
          control={
            <Switch checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
          }
          label={t('admin.licenses.activeOnly')}
        />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => open('new')}>
          {t('admin.licenses.assign')}
        </Button>
      </Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        {t('admin.licenses.notEnforced')}
        {settings.data &&
          ' ' +
            t('admin.licenses.settings', {
              trialDays: settings.data.trialDays,
              silver: settings.data.silverMaxProjects,
            })}
      </Alert>
      {licenses.isPending && <CenteredSpinner />}
      {licenses.isError && <Alert severity="error">{errorMessage(t, licenses.error)}</Alert>}
      {licenses.isSuccess && licenses.data.length === 0 && (
        <Typography color="text.secondary">{t('admin.licenses.empty')}</Typography>
      )}
      {licenses.isSuccess && licenses.data.length > 0 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('admin.licenses.user')}</TableCell>
                <TableCell>{t('admin.licenses.plan')}</TableCell>
                <TableCell>{t('admin.licenses.status')}</TableCell>
                <TableCell>{t('admin.licenses.projects')}</TableCell>
                <TableCell>{t('admin.licenses.period')}</TableCell>
                <TableCell>{t('admin.licenses.source')}</TableCell>
                <TableCell>{t('admin.licenses.note')}</TableCell>
                <TableCell align="right">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {licenses.data.map((l) => {
                const manual = l.source !== 'PAYMENT'
                const ended = l.status === 'EXPIRED' || l.status === 'REVOKED'
                return (
                  <TableRow key={l.id} hover>
                    <TableCell>
                      {l.userFullName}
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block' }}
                      >
                        {l.userEmail}
                      </Typography>
                    </TableCell>
                    <TableCell>{t(`admin.licenses.plans.${l.plan}`)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={STATUS_COLOR[l.status]}
                        label={t(`admin.licenses.statuses.${l.status}`)}
                      />
                    </TableCell>
                    <TableCell>{limit(l)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {date(l.startsAt)} → {date(l.revokedAt ?? l.endsAt)}
                    </TableCell>
                    <TableCell>{t(`admin.licenses.sources.${l.source}`)}</TableCell>
                    <TableCell>{l.note}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title={t('common.edit')}>
                        <span>
                          <IconButton
                            size="small"
                            disabled={!manual || l.status === 'REVOKED'}
                            onClick={() => open(l)}
                            aria-label={t('common.edit')}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title={t('admin.licenses.revoke')}>
                        <span>
                          <IconButton
                            size="small"
                            disabled={!manual || ended}
                            onClick={() => setToRevoke(l)}
                            aria-label={t('admin.licenses.revoke')}
                          >
                            <BlockIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {form && (
        <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
          <DialogTitle>
            {editing === 'new' ? t('admin.licenses.assign') : t('admin.licenses.edit')}
          </DialogTitle>
          <DialogContent>
            <TextField
              select
              label={t('admin.licenses.user')}
              value={form.userId}
              disabled={editing !== 'new'}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
            >
              {(users.data ?? []).map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.fullName} · {u.email}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label={t('admin.licenses.plan')}
              value={form.plan}
              onChange={(e) => setForm({ ...form, plan: e.target.value as LicensePlan })}
            >
              {LICENSE_PLANS.map((plan) => (
                <MenuItem key={plan} value={plan}>
                  {t(`admin.licenses.plans.${plan}`)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              type="date"
              label={t('admin.licenses.startsAt')}
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              label={t('admin.licenses.endsAt')}
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              helperText={
                form.plan === 'TRIAL' && editing === 'new'
                  ? t('admin.licenses.trialEndHint', { days: settings.data?.trialDays ?? 7 })
                  : t('admin.licenses.endsAtHint')
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {form.plan !== 'GOLD' && (
              <TextField
                type="number"
                label={t('admin.licenses.maxProjects')}
                value={form.maxProjects}
                placeholder={String(defaultLimit)}
                onChange={(e) => setForm({ ...form, maxProjects: e.target.value })}
                helperText={t('admin.licenses.maxProjectsHint', { count: defaultLimit })}
                slotProps={{ htmlInput: { min: 0 }, inputLabel: { shrink: true } }}
              />
            )}
            <TextField
              label={t('admin.licenses.note')}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              multiline
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button
              variant="contained"
              disabled={!form.userId || !form.startsAt || save.isPending}
              onClick={() => save.mutate(undefined)}
            >
              {t('common.save')}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <ConfirmDialog
        open={toRevoke !== null}
        message={t('admin.licenses.revokeConfirm', {
          plan: toRevoke ? t(`admin.licenses.plans.${toRevoke.plan}`) : '',
          name: toRevoke?.userFullName ?? '',
        })}
        destructive
        busy={revoke.isPending}
        confirmLabel={t('admin.licenses.revoke')}
        onClose={() => setToRevoke(null)}
        onConfirm={() => toRevoke && revoke.mutate(toRevoke.id)}
      />
    </Box>
  )
}
