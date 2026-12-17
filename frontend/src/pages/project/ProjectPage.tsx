import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DownloadIcon from '@mui/icons-material/Download'
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline'
import EditIcon from '@mui/icons-material/Edit'
import HistoryIcon from '@mui/icons-material/History'
import LockIcon from '@mui/icons-material/Lock'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import PeopleIcon from '@mui/icons-material/People'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import SettingsIcon from '@mui/icons-material/Settings'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { ApiError } from '../../api/client'
import { projectApi } from '../../api/endpoints'
import { errorMessage } from '../../app/errors'
import { useApiMutation, useIsDesktop } from '../../app/hooks'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { notify } from '../../components/notifyStore'
import { effectiveDocument, useEditor } from '../../editor/editorStore'
import { useAutosave } from '../../editor/useAutosave'
import { usePlayback } from '../../playback/playbackStore'
import { AthletesPanel } from './AthletesPanel'
import { AdminAccessDialog } from './dialogs/AdminAccessDialog'
import { useAuth } from '../../auth/authStore'
import { MembersDialog } from './dialogs/MembersDialog'
import { PublishedNotice, SkipInProgress } from './drafts'
import { ACCESS_CHECK_MS, useProjectAccessGuard } from './useProjectAccessGuard'
import { RenameDialog } from './dialogs/RenameDialog'
import { SettingsDialog } from './dialogs/SettingsDialog'
import { VersionsDialog } from './dialogs/VersionsDialog'
import { saveFile } from './fileSave'
import { PieceOverview } from './PieceOverview'
import { PiecesPanel } from './PiecesPanel'
import { useProjectUi, type Mode } from './projectUi'
import { HEARTBEAT_MS, useEditLock } from './useEditLock'
import { HelpLink } from '../../help/HelpLink'

type OpenDialog =
  'settings' | 'members' | 'adminAccess' | 'versions' | 'rename' | 'importReplace' | null

// "Only playback on this screen" can be closed, and stays closed on this device (#78).
const READ_ONLY_NOTICE_KEY = 'choreion.mobileReadOnlyClosed'

function noticeClosed(): boolean {
  try {
    return localStorage.getItem(READ_ONLY_NOTICE_KEY) === '1'
  } catch {
    return false
  }
}

function rememberNoticeClosed() {
  try {
    localStorage.setItem(READ_ONLY_NOTICE_KEY, '1')
  } catch {
    // storage unavailable: closed until the page is reloaded
  }
}

export function ProjectPage() {
  const { projectId = '' } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [readOnlyNoticeClosed, setReadOnlyNoticeClosed] = useState(noticeClosed)
  const isDesktop = useIsDesktop()
  const { mode, setMode, reset, pieceId, selectPiece } = useProjectUi()
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [dialog, setDialog] = useState<OpenDialog>(null)
  const [replaceFile, setReplaceFile] = useState<File | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    reset(projectId)
    useEditor.getState().reset()
  }, [projectId, reset])

  useProjectAccessGuard(projectId)
  // Checked again regularly and when the window gets the focus: a revoked access shows up at once.
  const project = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectApi.get(projectId),
    refetchInterval: ACCESS_CHECK_MS,
    refetchOnWindowFocus: true,
  })
  const document = useQuery({
    queryKey: ['document', projectId],
    queryFn: () => projectApi.document(projectId),
  })
  const myAthlete = useQuery({
    queryKey: ['my-athlete', projectId],
    queryFn: () => projectApi.myAthlete(projectId),
  })

  // Playback defaults (D63): athletes follow their own athlete, the others see the jury view.
  const myAthleteId = myAthlete.data?.athleteId ?? null
  const role = project.data?.role
  const myAthleteLoaded = myAthlete.isSuccess
  useEffect(() => {
    if (!myAthleteLoaded) return
    usePlayback.getState().init({
      view: role === 'ATHLETE' && myAthleteId ? 'athlete' : 'jury',
      athleteId: myAthleteId,
    })
  }, [projectId, myAthleteLoaded, myAthleteId, role])

  const canEdit = project.data?.access === 'EDIT'
  // Edit rights lost while the page is open (made athlete, project blocked): say so, back to playback.
  const hadEdit = useRef<boolean | null>(null)
  useEffect(() => {
    if (!project.data) return
    if (hadEdit.current === true && !canEdit) {
      notify(t('project.editLost'), 'warning')
      setMode('playback')
    }
    hadEdit.current = canEdit
  }, [project.data, canEdit, setMode, t])
  const owner = role === 'OWNER'
  const canForceRelease = role === 'OWNER' || role === 'ADMIN'
  const editAllowed = canEdit && isDesktop
  const wantEdit = editAllowed && mode === 'edit'

  const lockState = useEditLock(projectId, wantEdit, (error) => {
    setMode('playback')
    if (error instanceof ApiError && error.code === 'locked_by_other') {
      notify(t('project.lock.editingByOther', { name: error.details.holderName }), 'warning')
    } else {
      notify(`${t('project.lock.acquireFailed')}: ${errorMessage(t, error)}`, 'error')
    }
    void queryClient.invalidateQueries({ queryKey: ['lock', projectId] })
  })
  const editing = wantEdit && lockState === 'editing'
  const flush = useAutosave(projectId, editing)
  const pending = useEditor((s) => s.pending)

  /** Leaving edit mode saves pending changes first, while the lock is still held. */
  const changeMode = async (value: Mode) => {
    if (mode === 'edit' && value !== 'edit') await flush()
    setMode(value)
  }

  // While not editing, editors see whether someone else holds the lock.
  const lock = useQuery({
    queryKey: ['lock', projectId],
    queryFn: () => projectApi.lockStatus(projectId),
    enabled: canEdit && !wantEdit,
    refetchInterval: HEARTBEAT_MS,
  })
  const otherHolder =
    !wantEdit && lock.data?.locked && !lock.data.mine ? lock.data.holderName : null

  // Mobile or read-only: always playback.
  useEffect(() => {
    if (!editAllowed && mode === 'edit') setMode('playback')
  }, [editAllowed, mode, setMode])

  // Keep the selected piece valid; select the first one by default.
  const pieces = document.data?.pieces
  useEffect(() => {
    if (!pieces) return
    if (pieces.length === 0) {
      if (pieceId) selectPiece(null)
    } else if (!pieces.some((p) => p.id === pieceId)) {
      selectPiece((pieces.find((p) => !p.inProgress) ?? pieces[0]).id)
    }
  }, [pieces, pieceId, selectPiece])
  const userId = useAuth((s) => s.user?.id)

  const effective = useMemo(
    () => (document.data ? effectiveDocument(document.data, pending) : undefined),
    [document.data, pending],
  )

  const forceRelease = useApiMutation(() => projectApi.releaseLock(projectId, { force: true }), {
    invalidate: [['lock', projectId]],
    success: t('project.lock.released'),
  })
  const replace = useApiMutation((file: File) => projectApi.importReplace(projectId, file), {
    invalidate: [['document', projectId], ['project', projectId], ['projects']],
    success: t('project.replaced'),
    onSuccess: () => setReplaceFile(null),
  })

  const exportFile = async () => {
    setMenu(null)
    try {
      const { blob, filename } = await projectApi.exportFile(projectId)
      await saveFile(blob, filename ?? `${project.data?.name ?? 'progetto'}.choreion`)
    } catch (error) {
      notify(errorMessage(t, error), 'error')
    }
  }

  if (project.isPending || document.isPending) return <CenteredSpinner />
  if (project.isError || document.isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={<Button onClick={() => navigate('/')}>{t('common.back')}</Button>}
        >
          {t('project.loadError')}: {errorMessage(t, project.error ?? document.error)}
        </Alert>
      </Box>
    )
  }

  const doc = effective ?? document.data
  const piece = doc.pieces.find((p) => p.id === pieceId) ?? null
  const openDialog = (d: OpenDialog) => {
    setMenu(null)
    setDialog(d)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <Paper
        square
        elevation={1}
        sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, py: 0.5, flexWrap: 'wrap' }}
      >
        <IconButton onClick={() => navigate('/')} aria-label={t('common.back')}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h6" noWrap sx={{ flex: 1, minWidth: 0 }}>
          {project.data.name}
        </Typography>
        {!canEdit && <Chip size="small" icon={<LockIcon />} label={t('project.lock.readOnly')} />}
        {editAllowed && (
          <ToggleButtonGroup
            size="small"
            exclusive
            value={mode}
            onChange={(_, value: Mode | null) => value && void changeMode(value)}
          >
            <ToggleButton value="playback">
              <PlayArrowIcon fontSize="small" sx={{ mr: 0.5 }} />
              {t('project.modes.playback')}
            </ToggleButton>
            <ToggleButton value="edit" disabled={otherHolder !== null}>
              {wantEdit && lockState === 'acquiring' ? (
                <CircularProgress size={16} sx={{ mr: 0.5 }} />
              ) : (
                <EditIcon fontSize="small" sx={{ mr: 0.5 }} />
              )}
              {t('project.modes.edit')}
            </ToggleButton>
          </ToggleButtonGroup>
        )}
        <HelpLink topic={editAllowed ? 'editing' : 'playback'} size="medium" />
        {(canEdit || owner) && (
          <IconButton
            onClick={(e) => setMenu(e.currentTarget)}
            aria-label={t('project.menu.label')}
          >
            <MoreVertIcon />
          </IconButton>
        )}
        <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
          <MenuItem disabled={!editing} onClick={() => openDialog('rename')}>
            <ListItemIcon>
              <DriveFileRenameOutlineIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.rename')}
          </MenuItem>
          <MenuItem disabled={!editing} onClick={() => openDialog('settings')}>
            <ListItemIcon>
              <SettingsIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.settings')}
          </MenuItem>
          <MenuItem disabled={!canEdit} onClick={() => openDialog('members')}>
            <ListItemIcon>
              <PeopleIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.members')}
          </MenuItem>
          {owner && (
            <MenuItem onClick={() => openDialog('adminAccess')}>
              <ListItemIcon>
                <Badge
                  color="warning"
                  variant="dot"
                  invisible={!project.data?.pendingAccessRequests}
                >
                  <AdminPanelSettingsIcon fontSize="small" />
                </Badge>
              </ListItemIcon>
              {t('project.menu.adminAccess')}
            </MenuItem>
          )}
          <MenuItem disabled={!canEdit} onClick={() => openDialog('versions')}>
            <ListItemIcon>
              <HistoryIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.versions')}
          </MenuItem>
          <Divider />
          <MenuItem disabled={!project.data.filesAllowed} onClick={exportFile}>
            <ListItemIcon>
              <DownloadIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.export')}
          </MenuItem>
          <MenuItem
            disabled={!editing || !project.data.filesAllowed}
            onClick={() => {
              setMenu(null)
              fileInput.current?.click()
            }}
          >
            <ListItemIcon>
              <UploadFileIcon fontSize="small" />
            </ListItemIcon>
            {t('project.menu.importReplace')}
          </MenuItem>
        </Menu>
        <input
          ref={fileInput}
          type="file"
          accept=".choreion"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) setReplaceFile(file)
            e.target.value = ''
          }}
        />
      </Paper>

      {otherHolder && (
        <Alert
          severity="info"
          square
          action={
            canForceRelease && (
              <Button color="inherit" size="small" onClick={() => forceRelease.mutate(undefined)}>
                {t('project.lock.forceRelease')}
              </Button>
            )
          }
        >
          {t('project.lock.editingByOther', { name: otherHolder })}
        </Alert>
      )}
      {project.data.blocked && (
        <Alert severity="warning" square>
          {t(`project.blocked.${project.data.blocked}`, { owner: project.data.owner.fullName })}
        </Alert>
      )}
      {role === 'ATHLETE' && userId && (
        <PublishedNotice userId={userId} projectId={projectId} pieces={doc.pieces} />
      )}
      {/* Athletes skip the pieces still in progress (#108). */}
      <SkipInProgress
        projectId={projectId}
        pieces={pieces}
        pieceId={pieceId}
        selectPiece={selectPiece}
      />
      {owner && project.data.pendingAccessRequests > 0 && (
        <Alert
          severity="warning"
          square
          action={
            <Button color="inherit" size="small" onClick={() => openDialog('adminAccess')}>
              {t('project.adminAccess.review')}
            </Button>
          }
        >
          {t('project.adminAccess.pending', { count: project.data.pendingAccessRequests })}
        </Alert>
      )}
      {project.data.adminAccessUntil && (
        <Alert severity="info" square>
          {t('project.adminAccess.youHaveAccess', {
            owner: project.data.owner.fullName,
            date: new Date(project.data.adminAccessUntil).toLocaleString(i18n.language),
          })}
        </Alert>
      )}
      {canEdit && !isDesktop && !readOnlyNoticeClosed && (
        <Alert
          severity="info"
          square
          onClose={() => {
            setReadOnlyNoticeClosed(true)
            rememberNoticeClosed()
          }}
          slotProps={{ closeButton: { 'aria-label': t('common.close') } }}
        >
          {t('project.mobileReadOnly')}
        </Alert>
      )}

      {/* Desktop: three columns. Mobile: the field first, then pieces and athletes, page scrolls. */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          flex: 1,
          minHeight: 0,
          overflow: { xs: 'auto', md: 'hidden' },
        }}
      >
        <Paper
          square
          variant="outlined"
          sx={{
            width: { md: 300 },
            flexShrink: 0,
            overflow: { md: 'auto' },
            order: { xs: 2, md: 1 },
            borderTop: 0,
            borderBottom: 0,
            borderLeft: 0,
          }}
        >
          <PiecesPanel projectId={projectId} pieces={doc.pieces} editable={editing} />
        </Paper>
        <Box
          sx={{
            flex: { md: 1 },
            minWidth: 0,
            flexShrink: 0,
            display: 'flex',
            order: { xs: 1, md: 2 },
          }}
        >
          <PieceOverview
            doc={doc}
            piece={piece}
            editing={editing}
            showWarnings={canEdit}
            myAthleteId={myAthleteId}
          />
        </Box>
        <Paper
          square
          variant="outlined"
          sx={{
            width: { md: 300 },
            flexShrink: 0,
            overflow: { md: 'auto' },
            order: 3,
            borderTop: 0,
            borderBottom: 0,
            borderRight: 0,
          }}
        >
          <AthletesPanel
            projectId={projectId}
            athletes={doc.athletes}
            settings={doc.project.settings}
            piece={piece}
            myAthleteId={myAthleteId}
            editable={editing}
          />
        </Paper>
      </Box>

      {dialog === 'settings' && (
        <SettingsDialog
          projectId={projectId}
          settings={doc.project.settings}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'rename' && (
        <RenameDialog project={project.data} onClose={() => setDialog(null)} />
      )}
      {dialog === 'members' && (
        <MembersDialog
          projectId={projectId}
          athletes={doc.athletes}
          owner={owner}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'adminAccess' && (
        <AdminAccessDialog projectId={projectId} onClose={() => setDialog(null)} />
      )}
      {dialog === 'versions' && (
        <VersionsDialog projectId={projectId} editing={editing} onClose={() => setDialog(null)} />
      )}
      <ConfirmDialog
        open={replaceFile !== null}
        message={t('project.importReplaceConfirm')}
        destructive
        busy={replace.isPending}
        onConfirm={() => replaceFile && replace.mutate(replaceFile)}
        onClose={() => setReplaceFile(null)}
      />
    </Box>
  )
}
