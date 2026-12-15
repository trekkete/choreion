import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import LockIcon from '@mui/icons-material/Lock'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { projectApi } from '../api/endpoints'
import type { Plan, Project } from '../api/types'
import { errorMessage } from '../app/errors'
import { useApiMutation } from '../app/hooks'
import { CenteredSpinner } from '../components/CenteredSpinner'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { HelpLink } from '../help/HelpLink'

export function ProjectsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const projects = useQuery({ queryKey: ['projects'], queryFn: projectApi.list })
  const plan = useQuery({ queryKey: ['plan'], queryFn: projectApi.plan })
  const canCreate = plan.data?.canCreate ?? false
  const limited = plan.data?.plan != null && plan.data.maxProjects != null
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [toDelete, setToDelete] = useState<Project | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const create = useApiMutation(() => projectApi.create(name.trim(), description.trim() || null), {
    invalidate: [['projects'], ['plan']],
    success: t('projects.created'),
    onSuccess: (project) => navigate(`/projects/${project.id}`),
  })
  const importFile = useApiMutation((file: File) => projectApi.importAsNew(file), {
    invalidate: [['projects'], ['plan']],
    success: t('projects.imported'),
  })
  const remove = useApiMutation((id: string) => projectApi.remove(id), {
    invalidate: [['projects'], ['plan']],
    onSuccess: () => setToDelete(null),
  })
  const park = useApiMutation(
    ({ id, parked }: { id: string; parked: boolean }) => projectApi.setParked(id, parked),
    { invalidate: [['projects'], ['plan']] },
  )

  return (
    <Box sx={{ p: 3, maxWidth: 1100, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5">{t('projects.title')}</Typography>
        <HelpLink topic="start" />
        <Box sx={{ flex: 1 }} />
        {canCreate && (
          <>
            {plan.data?.canImport && (
              <Button startIcon={<UploadFileIcon />} onClick={() => fileInput.current?.click()}>
                {t('projects.import')}
              </Button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept=".choreion"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) importFile.mutate(file)
                e.target.value = ''
              }}
            />
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
              {t('projects.create')}
            </Button>
          </>
        )}
      </Box>

      {plan.data && <PlanSummary plan={plan.data} />}
      {projects.isPending && <CenteredSpinner />}
      {projects.isError && <Alert severity="error">{errorMessage(t, projects.error)}</Alert>}
      {projects.isSuccess && projects.data.length === 0 && (
        <Alert severity="info">{canCreate ? t('projects.emptyAdmin') : t('projects.empty')}</Alert>
      )}
      {projects.isSuccess && (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          }}
        >
          {projects.data.map((project) => (
            <Card key={project.id}>
              <CardActionArea onClick={() => navigate(`/projects/${project.id}`)}>
                <CardContent>
                  <Typography variant="h6">{project.name}</Typography>
                  {project.description && (
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {project.description}
                    </Typography>
                  )}
                  {project.role !== 'OWNER' && (
                    <Typography variant="caption" color="text.secondary" component="div">
                      {t('projects.ownedBy', { name: project.owner.fullName })}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {t('projects.updatedAt', {
                      date: new Date(project.updatedAt).toLocaleString(i18n.language),
                    })}
                  </Typography>
                </CardContent>
              </CardActionArea>
              <CardActions>
                <Chip
                  size="small"
                  label={t(`projectRoles.${project.role}`)}
                  color={project.access === 'EDIT' ? 'primary' : 'default'}
                  variant="outlined"
                />
                {project.blocked && (
                  <Chip
                    size="small"
                    icon={<LockIcon />}
                    label={t(`projects.blocked.${project.blocked}`)}
                  />
                )}
                {project.pendingAccessRequests > 0 && (
                  <Chip
                    size="small"
                    color="warning"
                    label={t('projects.accessRequests', { count: project.pendingAccessRequests })}
                  />
                )}
                <Box sx={{ flex: 1 }} />
                {project.role === 'OWNER' && (limited || project.parked) && (
                  <FormControlLabel
                    sx={{ mr: 0 }}
                    label={<Typography variant="body2">{t('projects.active')}</Typography>}
                    control={
                      <Switch
                        size="small"
                        checked={!project.parked}
                        slotProps={{ input: { title: t('projects.activeHint') } }}
                        disabled={park.isPending}
                        onChange={(e) => park.mutate({ id: project.id, parked: !e.target.checked })}
                      />
                    }
                  />
                )}
                {project.role === 'OWNER' && (
                  <Tooltip title={t('common.delete')}>
                    <IconButton size="small" onClick={() => setToDelete(project)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </CardActions>
            </Card>
          ))}
        </Box>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>{t('projects.create')}</DialogTitle>
        <DialogContent>
          <TextField
            label={t('common.name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
          <TextField
            label={t('common.description')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            minRows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>{t('common.cancel')}</Button>
          <Button
            variant="contained"
            disabled={!name.trim() || create.isPending}
            onClick={() => create.mutate(undefined)}
          >
            {t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        message={t('projects.deleteConfirm', { name: toDelete?.name })}
        destructive
        confirmLabel={t('common.delete')}
        busy={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </Box>
  )
}

/** The user's plan (#92): what it allows and, over the limit, what to do. */
function PlanSummary({ plan }: { plan: Plan }) {
  const { t, i18n } = useTranslation()
  const trial = useApiMutation(() => projectApi.startTrial(), {
    invalidate: [['plan'], ['projects']],
    success: t('projects.plan.trialStarted'),
  })
  if (plan.plan === null) {
    return (
      <>
        {plan.ownedProjects > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('projects.plan.none')}
          </Alert>
        )}
        {plan.trialAvailable && (
          <Alert
            severity="info"
            sx={{ mb: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                disabled={trial.isPending}
                onClick={() => trial.mutate(undefined)}
              >
                {t('projects.plan.startTrial')}
              </Button>
            }
          >
            {t('projects.plan.trialOffer')}
          </Alert>
        )}
      </>
    )
  }
  const name = t(`admin.licenses.plans.${plan.plan}`)
  const until = plan.endsAt
    ? t('projects.plan.until', { date: new Date(plan.endsAt).toLocaleDateString(i18n.language) })
    : ''
  const usage =
    plan.maxProjects === null
      ? t('projects.plan.unlimited', { count: plan.activeProjects })
      : t('projects.plan.usage', { active: plan.activeProjects, max: plan.maxProjects })
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {t('projects.plan.summary', { name, usage, until })}
          {plan.plan === 'TRIAL' && ` ${t('projects.plan.trialFiles')}`}
        </Typography>
        <HelpLink topic="plans" />
      </Box>
      {plan.overLimit && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('projects.plan.overLimit', { max: plan.maxProjects, active: plan.activeProjects })}
        </Alert>
      )}
    </>
  )
}
