import AddIcon from '@mui/icons-material/Add'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import EditNoteIcon from '@mui/icons-material/EditNote'
import PublishIcon from '@mui/icons-material/Publish'
import {
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../api/endpoints'
import type { ChoreographyDoc, PieceDoc } from '../../api/types'
import { useApiMutation } from '../../app/hooks'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import {
  effectiveMeritClass,
  endStep,
  orderedChoreographies,
  pieceDurationSeconds,
} from '../../domain/rules'
import { bpmLabel } from '../../domain/tempo'
import { ChoreographyDialog } from './dialogs/ChoreographyDialog'
import { PieceDialog } from './dialogs/PieceDialog'
import { useProjectUi } from './projectUi'

interface Props {
  projectId: string
  pieces: PieceDoc[]
  editable: boolean
}

type Deleting = { kind: 'piece'; item: PieceDoc } | { kind: 'choreography'; item: ChoreographyDoc }

export function PiecesPanel({ projectId, pieces, editable }: Props) {
  const { t } = useTranslation()
  const { pieceId, choreographyId, selectPiece, selectChoreography } = useProjectUi()
  const [pieceDialog, setPieceDialog] = useState<PieceDoc | 'new' | null>(null)
  const [choreoDialog, setChoreoDialog] = useState<{
    piece: PieceDoc
    choreography: ChoreographyDoc | null
  } | null>(null)
  const [deleting, setDeleting] = useState<Deleting | null>(null)
  const invalidate = [['document', projectId]]

  const setDraft = useApiMutation(
    (target: { kind: 'piece' | 'choreography'; id: string; draft: boolean }) =>
      target.kind === 'piece'
        ? contentApi.setPieceDraft(projectId, target.id, target.draft)
        : contentApi.setChoreographyDraft(projectId, target.id, target.draft),
    { invalidate },
  )
  const draftButton = (kind: 'piece' | 'choreography', id: string, draft: boolean) => (
    <Tooltip title={t(draft ? `project.drafts.publish_${kind}` : `project.drafts.toDraft_${kind}`)}>
      <IconButton
        size="small"
        aria-label={t(draft ? `project.drafts.publish_${kind}` : `project.drafts.toDraft_${kind}`)}
        disabled={setDraft.isPending}
        onClick={stop(() => setDraft.mutate({ kind, id, draft: !draft }))}
      >
        {draft ? <PublishIcon fontSize="small" /> : <EditNoteIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  )
  const draftChip = (
    <Chip
      size="small"
      variant="outlined"
      color="warning"
      label={t('project.drafts.chip')}
      sx={{ ml: 1, height: 20 }}
    />
  )

  const reorder = useApiMutation((ids: string[]) => contentApi.reorderPieces(projectId, ids), {
    invalidate,
  })
  const remove = useApiMutation(
    (target: Deleting) =>
      target.kind === 'piece'
        ? contentApi.deletePiece(projectId, target.item.id)
        : contentApi.deleteChoreography(projectId, target.item.id),
    {
      invalidate,
      onSuccess: () => {
        if (deleting?.kind === 'piece' && deleting.item.id === pieceId) selectPiece(null)
        if (deleting?.kind === 'choreography' && deleting.item.id === choreographyId)
          selectChoreography(null)
        setDeleting(null)
      },
    },
  )

  const move = (index: number, delta: number) => {
    const ids = pieces.map((p) => p.id)
    const [moved] = ids.splice(index, 1)
    ids.splice(index + delta, 0, moved)
    reorder.mutate(ids)
  }

  const stop = (fn: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation()
    fn()
  }

  return (
    <Box>
      <List
        dense
        subheader={
          <ListSubheader sx={{ display: 'flex', alignItems: 'center' }}>
            <Box sx={{ flex: 1 }}>{t('project.pieces')}</Box>
            {editable && (
              <Tooltip title={t('project.addPiece')}>
                <IconButton size="small" onClick={() => setPieceDialog('new')}>
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </ListSubheader>
        }
      >
        {pieces.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
            {t('project.noPieces')}
          </Typography>
        )}
        {pieces.map((piece, index) => {
          const selected = piece.id === pieceId
          const meritClass = effectiveMeritClass(piece)
          return (
            <Box key={piece.id}>
              <ListItemButton selected={selected} onClick={() => selectPiece(piece.id)}>
                <ListItemText
                  primary={
                    <>
                      {piece.name}
                      {piece.draft && !piece.inProgress && draftChip}
                    </>
                  }
                  secondary={
                    piece.inProgress
                      ? t('project.drafts.inProgress')
                      : `${meritClass ?? '—'} · ${bpmLabel(piece)} · ${t('project.stepsShort', { steps: piece.lengthSteps })} · ${pieceDurationSeconds(piece)} s`
                  }
                  sx={piece.inProgress ? { opacity: 0.6 } : undefined}
                />
                {editable && selected && (
                  <Box sx={{ display: 'flex', flexShrink: 0 }}>
                    {draftButton('piece', piece.id, !!piece.draft)}
                    <Tooltip title={t('project.moveUp')}>
                      <span>
                        <IconButton
                          size="small"
                          disabled={index === 0}
                          onClick={stop(() => move(index, -1))}
                        >
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title={t('project.moveDown')}>
                      <span>
                        <IconButton
                          size="small"
                          disabled={index === pieces.length - 1}
                          onClick={stop(() => move(index, 1))}
                        >
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title={t('common.edit')}>
                      <IconButton size="small" onClick={stop(() => setPieceDialog(piece))}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('common.delete')}>
                      <IconButton
                        size="small"
                        onClick={stop(() => setDeleting({ kind: 'piece', item: piece }))}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}
              </ListItemButton>
              <Collapse in={selected} unmountOnExit>
                <List dense disablePadding sx={{ pl: 2, bgcolor: 'action.hover' }}>
                  {piece.choreographies.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
                      {t('project.noChoreographies')}
                    </Typography>
                  )}
                  {orderedChoreographies(piece).map((c, i) => (
                    <ListItemButton
                      key={c.id}
                      selected={c.id === choreographyId}
                      onClick={() => selectChoreography(c.id)}
                    >
                      <ListItemText
                        primary={
                          <>
                            {`${i + 1}. ${c.name}`}
                            {c.draft && draftChip}
                          </>
                        }
                        secondary={t('project.stepsRange', { from: c.startStep, to: endStep(c) })}
                      />
                      {editable && c.id === choreographyId && (
                        <Box sx={{ display: 'flex', flexShrink: 0 }}>
                          {draftButton('choreography', c.id, !!c.draft)}
                          <Tooltip title={t('common.edit')}>
                            <IconButton
                              size="small"
                              onClick={stop(() => setChoreoDialog({ piece, choreography: c }))}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={t('common.delete')}>
                            <IconButton
                              size="small"
                              onClick={stop(() => setDeleting({ kind: 'choreography', item: c }))}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      )}
                    </ListItemButton>
                  ))}
                  {editable && (
                    <Box sx={{ px: 1, py: 0.5 }}>
                      <Button
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => setChoreoDialog({ piece, choreography: null })}
                      >
                        {t('project.addChoreography')}
                      </Button>
                    </Box>
                  )}
                </List>
              </Collapse>
            </Box>
          )
        })}
      </List>

      {pieceDialog !== null && (
        <PieceDialog
          projectId={projectId}
          piece={pieceDialog === 'new' ? null : pieceDialog}
          onClose={() => setPieceDialog(null)}
        />
      )}
      {choreoDialog && (
        <ChoreographyDialog
          projectId={projectId}
          piece={choreoDialog.piece}
          choreography={choreoDialog.choreography}
          onClose={() => setChoreoDialog(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        message={
          deleting?.kind === 'piece'
            ? t('project.deletePieceConfirm', { name: deleting.item.name })
            : t('project.deleteChoreographyConfirm', { name: deleting?.item.name })
        }
        destructive
        confirmLabel={t('common.delete')}
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </Box>
  )
}
