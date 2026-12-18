import BrushIcon from '@mui/icons-material/Brush'
import DeleteIcon from '@mui/icons-material/Delete'
import FlipIcon from '@mui/icons-material/Flip'
import SaveIcon from '@mui/icons-material/Save'
import UndoIcon from '@mui/icons-material/Undo'
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { projectApi } from '../api/endpoints'
import type { ProjectDocument } from '../api/types'
import { useApiMutation } from '../app/hooks'
import { centred, type CustomFormation } from '../domain/formations'
import type { Point } from '../domain/geometry'
import { useEditor } from './editorStore'

interface Props {
  doc: ProjectDocument
  /** Arrival places of the selected athletes, to save them as a formation. */
  selectionArrival: () => Point[]
}

/**
 * Custom arrival formations (#101) in the formation tool: choose a saved one (mirrored or rotated
 * like the others), draw a new one place by place, save the arrival of the selected group, delete.
 * Saved in the project settings, so they travel with the project file.
 */
export function CustomFormationControls({ doc, selectionArrival }: Props) {
  const { t } = useTranslation()
  const editor = useEditor()
  const { formation, customFormationId, formationDraft } = editor
  const saved = doc.project.settings.customFormations ?? []
  const [naming, setNaming] = useState<Point[] | null>(null)
  const [name, setName] = useState('')
  const projectId = doc.project.id

  const save = useApiMutation(
    (formations: CustomFormation[]) =>
      projectApi.updateSettings(projectId, {
        ...doc.project.settings,
        customFormations: formations,
      }),
    {
      invalidate: [
        ['document', projectId],
        ['project', projectId],
      ],
    },
  )

  const store = (points: Point[]) => {
    const id = crypto.randomUUID()
    const formationName =
      name.trim() || t('editor.customFormation.defaultName', { n: saved.length + 1 })
    save.mutate([...saved, { id, name: formationName, points: centred(points) }], {
      onSuccess: () => {
        editor.setCustomFormationId(id)
        editor.setFormationDraft(null)
        setNaming(null)
        setName('')
      },
    })
  }

  const remove = () => {
    if (!customFormationId) return
    save.mutate(
      saved.filter((f) => f.id !== customFormationId),
      { onSuccess: () => editor.setCustomFormationId(null) },
    )
  }

  if (formationDraft) {
    return (
      <>
        <Typography variant="body2" color="secondary">
          {t('editor.customFormation.drawing', { count: formationDraft.length })}
        </Typography>
        <Tooltip title={t('editor.customFormation.undoPlace')}>
          <span>
            <IconButton
              size="small"
              disabled={formationDraft.length === 0}
              onClick={() => editor.setFormationDraft(formationDraft.slice(0, -1))}
            >
              <UndoIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Button
          size="small"
          variant="contained"
          startIcon={<SaveIcon />}
          disabled={formationDraft.length === 0}
          onClick={() => setNaming(formationDraft)}
        >
          {t('editor.customFormation.save')}
        </Button>
        <Button size="small" onClick={() => editor.setFormationDraft(null)}>
          {t('common.cancel')}
        </Button>
        <NameDialog
          open={naming !== null}
          name={name}
          setName={setName}
          busy={save.isPending}
          onCancel={() => setNaming(null)}
          onSave={() => naming && store(naming)}
        />
      </>
    )
  }

  return (
    <>
      <TextField
        select
        size="small"
        label={t('editor.customFormation.label')}
        value={customFormationId ?? ''}
        onChange={(e) => editor.setCustomFormationId(e.target.value || null)}
        sx={{ width: 170 }}
        margin="none"
        disabled={saved.length === 0}
        // No helper text under the field: it would push it up, out of line with the toolbar.
        // The empty state is written inside it, like a placeholder.
        slotProps={{
          inputLabel: { shrink: true },
          select: {
            displayEmpty: true,
            renderValue: (value) => {
              const chosen = saved.find((f) => f.id === value)
              return chosen ? (
                `${chosen.name} (${chosen.points.length})`
              ) : (
                <Box component="span" sx={{ color: 'text.disabled' }}>
                  {t(
                    saved.length === 0
                      ? 'editor.customFormation.none'
                      : 'editor.customFormation.pick',
                  )}
                </Box>
              )
            },
          },
        }}
      >
        {saved.map((f) => (
          <MenuItem key={f.id} value={f.id}>
            {f.name} ({f.points.length})
          </MenuItem>
        ))}
      </TextField>
      <Tooltip title={t('editor.customFormation.mirror')}>
        <FormControlLabel
          sx={{ mr: 0 }}
          control={
            <Checkbox
              size="small"
              checked={!!formation.mirrored}
              onChange={(e) => editor.setFormation({ ...formation, mirrored: e.target.checked })}
              icon={<FlipIcon fontSize="small" color="disabled" />}
              checkedIcon={<FlipIcon fontSize="small" color="primary" />}
              slotProps={{ input: { 'aria-label': t('editor.customFormation.mirror') } }}
            />
          }
          label=""
        />
      </Tooltip>
      <Tooltip title={t('editor.customFormation.draw')}>
        <IconButton size="small" onClick={() => editor.setFormationDraft([])}>
          <BrushIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('editor.customFormation.fromGroup')}>
        <IconButton
          size="small"
          aria-label={t('editor.customFormation.fromGroup')}
          onClick={() => {
            const points = selectionArrival()
            if (points.length > 0) setNaming(points)
          }}
        >
          <SaveIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('editor.customFormation.delete')}>
        <span>
          <IconButton size="small" disabled={!customFormationId || save.isPending} onClick={remove}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <NameDialog
        open={naming !== null}
        name={name}
        setName={setName}
        busy={save.isPending}
        onCancel={() => setNaming(null)}
        onSave={() => naming && store(naming)}
      />
    </>
  )
}

function NameDialog(props: {
  open: boolean
  name: string
  setName: (name: string) => void
  busy: boolean
  onCancel: () => void
  onSave: () => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog open={props.open} onClose={props.onCancel}>
      <DialogTitle>{t('editor.customFormation.nameTitle')}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          label={t('editor.customFormation.name')}
          value={props.name}
          onChange={(e) => props.setName(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 80 } }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') props.onSave()
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={props.onCancel}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={props.busy} onClick={props.onSave}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
