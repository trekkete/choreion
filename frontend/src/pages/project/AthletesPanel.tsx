import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import {
  Avatar,
  Box,
  Chip,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../api/endpoints'
import {
  CATEGORIES,
  type Athlete,
  type AthleteCategory,
  type PieceDoc,
  type ProjectSettings,
} from '../../api/types'
import { useApiMutation } from '../../app/hooks'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { isVisibleIn } from '../../domain/rules'
import { useEditor } from '../../editor/editorStore'
import { usePlayback } from '../../playback/playbackStore'
import { AthleteDialog } from './dialogs/AthleteDialog'
import { useProjectUi } from './projectUi'

interface Props {
  projectId: string
  athletes: Athlete[]
  settings: ProjectSettings
  piece: PieceDoc | null
  myAthleteId: string | null
  editable: boolean
}

export function AthletesPanel({
  projectId,
  athletes,
  settings,
  piece,
  myAthleteId,
  editable,
}: Props) {
  const { t } = useTranslation()
  const { athleteId, selectAthlete } = useProjectUi()
  const group = useEditor((s) => s.group)
  const toggleGroup = useEditor((s) => s.toggleGroup)
  const setGroup = useEditor((s) => s.setGroup)
  const [dialog, setDialog] = useState<{
    athlete: Athlete | null
    category?: AthleteCategory
  } | null>(null)
  const [toDelete, setToDelete] = useState<Athlete | null>(null)
  const remove = useApiMutation((id: string) => contentApi.deleteAthlete(projectId, id), {
    invalidate: [['document', projectId]],
    onSuccess: () => setToDelete(null),
  })

  return (
    <Box>
      {CATEGORIES.map((category) => {
        const list = athletes
          .filter((a) => a.category === category)
          .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
        const hidden = piece !== null && !isVisibleIn(category, piece)
        return (
          <List
            key={category}
            dense
            subheader={
              <ListSubheader sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    bgcolor: settings.categoryColors[category],
                  }}
                />
                <Box sx={{ flex: 1 }}>
                  {t(`categories.${category}`)} ({list.length})
                </Box>
                {editable && (
                  <Tooltip title={t('project.addAthlete')}>
                    <IconButton size="small" onClick={() => setDialog({ athlete: null, category })}>
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </ListSubheader>
            }
          >
            {hidden && list.length > 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ px: 2 }}>
                {t('project.flagBearersHidden')}
              </Typography>
            )}
            {list.map((athlete) => (
              <ListItemButton
                key={athlete.id}
                selected={athlete.id === athleteId}
                onClick={(e) => {
                  // Shift/Ctrl+click: add to or remove from the group edited together.
                  if (
                    (e.shiftKey || e.ctrlKey || e.metaKey) &&
                    athleteId &&
                    athlete.id !== athleteId
                  ) {
                    toggleGroup(athlete.id)
                    return
                  }
                  setGroup([])
                  selectAthlete(athlete.id === athleteId ? null : athlete.id)
                  // In playback the athlete view / free view follow the clicked athlete.
                  if (!editable) usePlayback.getState().setAthlete(athlete.id)
                }}
                sx={{
                  opacity: hidden ? 0.5 : 1,
                  outline: group.includes(athlete.id) ? '2px dashed' : 'none',
                  outlineColor: 'primary.main',
                  outlineOffset: -2,
                }}
              >
                <ListItemAvatar sx={{ minWidth: 44 }}>
                  <Avatar
                    sx={{
                      width: 30,
                      height: 30,
                      fontSize: 14,
                      fontWeight: 700,
                      bgcolor: settings.categoryColors[category],
                      color: '#fff',
                    }}
                  >
                    {athlete.initial}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={athlete.name} />
                {athlete.id === myAthleteId && (
                  <Chip size="small" color="primary" label={t('project.you')} />
                )}
                {editable && athlete.id === athleteId && (
                  <Box sx={{ display: 'flex', flexShrink: 0 }}>
                    <Tooltip title={t('common.edit')}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDialog({ athlete })
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation()
                          setToDelete(athlete)
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}
              </ListItemButton>
            ))}
          </List>
        )
      })}
      {athletes.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2 }}>
          {t('project.noAthletes')}
        </Typography>
      )}
      {dialog && (
        <AthleteDialog
          projectId={projectId}
          athlete={dialog.athlete}
          defaultCategory={dialog.category}
          onClose={() => setDialog(null)}
        />
      )}
      <ConfirmDialog
        open={toDelete !== null}
        message={t('project.deleteAthleteConfirm', { name: toDelete?.name })}
        destructive
        confirmLabel={t('common.delete')}
        busy={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </Box>
  )
}
