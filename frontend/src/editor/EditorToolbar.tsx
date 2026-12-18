import AccessibilityIcon from '@mui/icons-material/Accessibility'
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown'
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh'
import CloudDoneIcon from '@mui/icons-material/CloudDone'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import CopyAllIcon from '@mui/icons-material/CopyAll'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import FlipIcon from '@mui/icons-material/Flip'
import GestureIcon from '@mui/icons-material/Gesture'
import GridViewIcon from '@mui/icons-material/GridView'
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom'
import NearMeIcon from '@mui/icons-material/NearMe'
import RedoIcon from '@mui/icons-material/Redo'
import RotateRightIcon from '@mui/icons-material/RotateRight'
import RouteIcon from '@mui/icons-material/Route'
import StraightenIcon from '@mui/icons-material/Straighten'
import TimelineIcon from '@mui/icons-material/Timeline'
import UndoIcon from '@mui/icons-material/Undo'
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Position, ProjectDocument } from '../api/types'
import type { FormationKind } from '../domain/formations'
import { linePath, normalizeAngle, stillPath } from '../domain/geometry'
import { isVisibleIn, orderedChoreographies } from '../domain/rules'
import { useProjectUi } from '../pages/project/projectUi'
import { movementOf, useEditor, type Tool } from './editorStore'
import { DistributeDialog } from './DistributeDialog'
import {
  athleteById,
  editContext,
  faceJuryOnArrival,
  planMovements,
  positionCount,
  setMovements,
  startOf,
  withArrivalFacing,
} from './operations'
import { CustomFormationControls } from './CustomFormationControls'
import { reportPlan } from './planIssues'
import { HelpLink } from '../help/HelpLink'

const TOOLS: Array<{ tool: Tool; icon: React.ReactNode }> = [
  { tool: 'select', icon: <NearMeIcon fontSize="small" /> },
  { tool: 'steps', icon: <TimelineIcon fontSize="small" /> },
  { tool: 'freehand', icon: <GestureIcon fontSize="small" /> },
  { tool: 'line', icon: <StraightenIcon fontSize="small" /> },
  { tool: 'curve', icon: <RouteIcon fontSize="small" /> },
  { tool: 'clone', icon: <ContentCopyIcon fontSize="small" /> },
  { tool: 'mirror', icon: <FlipIcon fontSize="small" /> },
  { tool: 'rotate', icon: <RotateRightIcon fontSize="small" /> },
  { tool: 'formation', icon: <GridViewIcon fontSize="small" /> },
]

/** Tools by subject: drawing one path, copying one, moving the whole group. */
const TOOL_GROUPS: Tool[][] = [
  ['select', 'steps', 'freehand', 'line', 'curve'],
  ['clone', 'mirror'],
  ['rotate', 'formation'],
]

/** A labelled switch of the options row, with the longer explanation as tooltip. */
function OptionSwitch(props: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  hint: string
}) {
  return (
    <Tooltip title={props.hint}>
      <FormControlLabel
        sx={{ mr: 0 }}
        control={
          <Switch
            size="small"
            checked={props.checked}
            onChange={(e) => props.onChange(e.target.checked)}
          />
        }
        label={<Typography variant="body2">{props.label}</Typography>}
      />
    </Tooltip>
  )
}

const FORMATIONS: FormationKind[] = ['line', 'block', 'arc', 'circle', 'v', 'custom']
const FACINGS = [0, 90, 180, 270]

interface Props {
  doc: ProjectDocument
  pieceId: string
  choreographyId: string
}

/** Drawing tools and actions on the selected athlete(s) of the current choreography. */
export function EditorToolbar({ doc, pieceId, choreographyId }: Props) {
  const { t } = useTranslation()
  const primaryId = useProjectUi((s) => s.athleteId)
  const editor = useEditor()
  const { tool, snap, group, angle, formation, history, future, dirty, stepIndex, faceJury } =
    editor
  const { plannedPaths, autoAssign } = editor
  const [distributing, setDistributing] = useState(false)
  const [copyMenu, setCopyMenu] = useState<HTMLElement | null>(null)
  const [actionsMenu, setActionsMenu] = useState<HTMLElement | null>(null)
  const ctx = editContext(doc, pieceId, choreographyId)
  const primary = ctx && primaryId ? athleteById(ctx, primaryId) : undefined
  const selection = primary ? [primary.id, ...group.filter((g) => g !== primary.id)] : []
  const hasMovement = !!(ctx && selection.some((id) => movementOf(ctx.doc, choreographyId, id)))

  // Keyboard: digits select tools, Delete removes the movement of the selection.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const index = Number(event.key) - 1
      if (index >= 0 && index < TOOLS.length) useEditor.getState().setTool(TOOLS[index].tool)
      if (event.key === 'Delete') removeMovements()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!ctx) return null

  const applyTo = (label: string, build: (id: string) => Position[] | null) => {
    const entries = selection
      .map((id) => ({ athleteId: id, positions: build(id) }))
      .filter((e): e is { athleteId: string; positions: Position[] } => e.positions !== null)
    if (entries.length > 0) editor.apply(setMovements(ctx, entries, label))
  }

  function removeMovements() {
    if (!ctx) return
    const entries = selection
      .filter((id) => movementOf(ctx.doc, choreographyId, id))
      .map((id) => ({ athleteId: id, positions: null }))
    if (entries.length > 0) editor.apply(setMovements(ctx, entries, 'delete'))
  }

  /** Arrival of each selected athlete: end of its movement, otherwise where it starts. */
  const selectionArrival = () =>
    selection.flatMap((id) => {
      const end = movementOf(ctx.doc, choreographyId, id)?.at(-1) ?? startOf(ctx, id)?.point
      return end ? [{ x: end.x, y: end.y }] : []
    })

  /** Path suggester (#102): same start and arrival, paths rebuilt following the regulation. */
  const suggestPaths = () => {
    const items = selection.flatMap((id) => {
      const end = movementOf(ctx.doc, choreographyId, id)?.at(-1)
      const start = startOf(ctx, id)
      return end && start
        ? [{ athleteId: id, start: start.point, end: { x: end.x, y: end.y } }]
        : []
    })
    const visibleIds = ctx.doc.athletes
      .filter((a) => isVisibleIn(a.category, ctx.piece))
      .map((a) => a.id)
    const { entries, issues } = planMovements(ctx, items, visibleIds)
    if (entries.length > 0)
      editor.apply(setMovements(ctx, withArrivalFacing(entries, faceJury), 'planner'))
    reportPlan(t, ctx.doc.athletes, issues, entries.length)
  }

  const standStill = () =>
    applyTo('still', (id) => {
      const start = startOf(ctx, id)
      const athlete = athleteById(ctx, id)
      return start && athlete ? stillPath(start.point, positionCount(ctx, athlete)) : null
    })

  /** Arrival figure copied from the end of another choreography of the piece. */
  const copyFigure = (sourceId: string) => {
    setCopyMenu(null)
    const source = ctx.piece.choreographies.find((c) => c.id === sourceId)
    if (!source) return
    applyTo('copy figure', (id) => {
      const target = source.movements.find((m) => m.athleteId === id)?.positions.at(-1)
      const start = startOf(ctx, id)
      const athlete = athleteById(ctx, id)
      if (!target || !start || !athlete) return null
      const path = linePath(start.point, target, positionCount(ctx, athlete))
      return faceJury ? faceJuryOnArrival(path) : path
    })
  }

  const setFacing = (value: number | null) => {
    if (!primary || stepIndex === null) return
    const path = movementOf(ctx.doc, choreographyId, primary.id)
    if (!path || stepIndex >= path.length) return
    const updated = path.map((p, i) => {
      if (i !== stepIndex) return p
      return value === null ? { x: p.x, y: p.y } : { x: p.x, y: p.y, facing: normalizeAngle(value) }
    })
    editor.apply(setMovements(ctx, [{ athleteId: primary.id, positions: updated }], 'facing'))
  }
  const currentFacing =
    primary && stepIndex !== null
      ? (movementOf(ctx.doc, choreographyId, primary.id)?.[stepIndex]?.facing ?? null)
      : null

  const others = orderedChoreographies(ctx.piece).filter(
    (c) => c.id !== choreographyId && c.movements.length > 0,
  )

  const drawingTools: Tool[] = ['steps', 'freehand', 'line', 'curve', 'clone', 'mirror']
  const groupTool = tool === 'rotate' || tool === 'formation'
  const snapSwitch = (
    <OptionSwitch
      checked={snap}
      onChange={editor.setSnap}
      label={t('editor.options.snap')}
      hint={t('editor.snap')}
    />
  )
  const faceJurySwitch = (
    <OptionSwitch
      checked={faceJury}
      onChange={editor.setFaceJury}
      label={t('editor.options.faceJury')}
      hint={t('editor.faceJury')}
    />
  )
  const runAction = (action: () => void) => {
    setActionsMenu(null)
    action()
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {/* Main row: tools, undo/redo, actions on the movement, status */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        {TOOL_GROUPS.map((groupTools, g) => (
          <ToggleButtonGroup
            key={g}
            size="small"
            exclusive
            value={tool}
            onChange={(_, v: Tool | null) => v && editor.setTool(v)}
            aria-label={t(`editor.toolGroups.${g}`)}
          >
            {groupTools.map((value) => (
              <Tooltip
                key={value}
                // Above the buttons: below them it would cover the options row.
                placement="top"
                title={`${t(`editor.tools.${value}`)} (${TOOLS.findIndex((x) => x.tool === value) + 1}) — ${t(`editor.hints.${value}`)}`}
              >
                <ToggleButton value={value} aria-label={t(`editor.tools.${value}`)}>
                  {TOOLS.find((x) => x.tool === value)?.icon}
                </ToggleButton>
              </Tooltip>
            ))}
          </ToggleButtonGroup>
        ))}
        <Divider orientation="vertical" flexItem />
        <Tooltip title={`${t('editor.undo')} (Ctrl+Z)`}>
          <span>
            <IconButton
              size="small"
              disabled={history.length === 0}
              onClick={editor.undo}
              aria-label={t('editor.undo')}
            >
              <UndoIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={`${t('editor.redo')} (Ctrl+Shift+Z)`}>
          <span>
            <IconButton
              size="small"
              disabled={future.length === 0}
              onClick={editor.redo}
              aria-label={t('editor.redo')}
            >
              <RedoIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Divider orientation="vertical" flexItem />
        <Button
          size="small"
          endIcon={<ArrowDropDownIcon />}
          disabled={selection.length === 0}
          onClick={(e) => setActionsMenu(e.currentTarget)}
        >
          {t('editor.actions.button')}
        </Button>
        <Menu
          anchorEl={actionsMenu}
          open={actionsMenu !== null}
          onClose={() => setActionsMenu(null)}
        >
          <MenuItem onClick={() => runAction(standStill)}>
            <ListItemIcon>
              <AccessibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('editor.actions.standStill')} />
          </MenuItem>
          <MenuItem disabled={!hasMovement} onClick={() => runAction(suggestPaths)}>
            <ListItemIcon>
              <AutoFixHighIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={t('editor.actions.planner')}
              secondary={t('editor.actions.plannerHint')}
            />
          </MenuItem>
          <MenuItem disabled={!hasMovement} onClick={() => runAction(() => setDistributing(true))}>
            <ListItemIcon>
              <HourglassBottomIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={t('editor.actions.distribute')}
              secondary={t('editor.actions.distributeHint')}
            />
          </MenuItem>
          <MenuItem
            disabled={others.length === 0}
            onClick={(e) => {
              setCopyMenu(e.currentTarget)
              setActionsMenu(null)
            }}
          >
            <ListItemIcon>
              <CopyAllIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('editor.actions.copyFigure')} />
          </MenuItem>
          <Divider />
          <MenuItem disabled={!hasMovement} onClick={() => runAction(removeMovements)}>
            <ListItemIcon>
              <DeleteOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('editor.actions.delete')} secondary="Canc" />
          </MenuItem>
        </Menu>
        <Menu anchorEl={copyMenu} open={copyMenu !== null} onClose={() => setCopyMenu(null)}>
          {others.map((c) => (
            <MenuItem key={c.id} onClick={() => copyFigure(c.id)}>
              {c.name}
            </MenuItem>
          ))}
        </Menu>
        {distributing && (
          <DistributeDialog
            ctx={ctx}
            athleteIds={selection.filter((id) => movementOf(ctx.doc, choreographyId, id))}
            onClose={() => setDistributing(false)}
          />
        )}

        <Box sx={{ flex: 1 }} />
        {group.length > 0 && (
          <Chip
            size="small"
            label={t('editor.group', { count: selection.length })}
            onDelete={() => editor.setGroup([])}
          />
        )}
        {!primary && (
          <Typography variant="caption" color="text.secondary">
            {t('editor.selectAthlete')}
          </Typography>
        )}
        <HelpLink topic="drawing" />
        <Tooltip title={dirty.length > 0 ? t('editor.saving') : t('editor.saved')}>
          {dirty.length > 0 ? (
            <CloudUploadIcon fontSize="small" color="action" />
          ) : (
            <CloudDoneIcon fontSize="small" color="success" />
          )}
        </Tooltip>
      </Box>

      {/* Options of the current tool only */}
      <Box
        role="group"
        aria-label={t('editor.options.of', { tool: t(`editor.tools.${tool}`) })}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap',
          px: 1.5,
          py: 0.75,
          borderRadius: 1,
          bgcolor: 'action.hover',
          minHeight: 44,
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
          {t(`editor.tools.${tool}`)}
        </Typography>
        {
          <>
            {tool === 'select' &&
              (stepIndex !== null && primary ? (
                <TextField
                  select
                  size="small"
                  label={t('editor.facing', { step: stepIndex })}
                  value={currentFacing === null ? 'auto' : String(currentFacing)}
                  onChange={(e) =>
                    setFacing(e.target.value === 'auto' ? null : Number(e.target.value))
                  }
                  sx={{ width: 190 }}
                  margin="none"
                >
                  <MenuItem value="auto">{t('editor.facings.auto')}</MenuItem>
                  {FACINGS.map((f) => (
                    <MenuItem key={f} value={String(f)}>
                      {t(`editor.facings.${f}`)}
                    </MenuItem>
                  ))}
                  {currentFacing !== null && !FACINGS.includes(currentFacing) && (
                    <MenuItem value={String(currentFacing)}>{currentFacing}°</MenuItem>
                  )}
                </TextField>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('editor.hints.select')}
                </Typography>
              ))}
            {drawingTools.includes(tool) && (
              <>
                <Typography variant="body2" color="text.secondary">
                  {t(`editor.hints.${tool}`)}
                </Typography>
                {snapSwitch}
                {faceJurySwitch}
              </>
            )}
            {tool === 'rotate' && (
              <>
                <TextField
                  size="small"
                  type="number"
                  label={t('editor.angle')}
                  value={angle}
                  onChange={(e) => editor.setAngle(Number(e.target.value))}
                  sx={{ width: 110 }}
                  margin="none"
                />
                {snapSwitch}
                {faceJurySwitch}
              </>
            )}
            {tool === 'formation' && (
              <>
                <TextField
                  select
                  size="small"
                  label={t('editor.formation')}
                  value={formation.kind}
                  onChange={(e) =>
                    editor.setFormation({ ...formation, kind: e.target.value as FormationKind })
                  }
                  sx={{ width: 130 }}
                  margin="none"
                >
                  {FORMATIONS.map((f) => (
                    <MenuItem key={f} value={f}>
                      {t(`editor.formations.${f}`)}
                    </MenuItem>
                  ))}
                </TextField>
                {formation.kind === 'custom' ? (
                  <CustomFormationControls doc={doc} selectionArrival={selectionArrival} />
                ) : (
                  <TextField
                    size="small"
                    type="number"
                    label={t('editor.spacing')}
                    value={formation.spacing}
                    onChange={(e) =>
                      editor.setFormation({ ...formation, spacing: Number(e.target.value) })
                    }
                    slotProps={{ htmlInput: { step: 0.5, min: 0.5 } }}
                    sx={{ width: 100 }}
                    margin="none"
                  />
                )}
                <TextField
                  size="small"
                  type="number"
                  label={t('editor.rotation')}
                  value={formation.rotation}
                  onChange={(e) =>
                    editor.setFormation({ ...formation, rotation: Number(e.target.value) })
                  }
                  sx={{ width: 100 }}
                  margin="none"
                />
                {formation.kind === 'block' && (
                  <TextField
                    size="small"
                    type="number"
                    label={t('editor.columns')}
                    value={formation.columns ?? 4}
                    onChange={(e) =>
                      editor.setFormation({ ...formation, columns: Number(e.target.value) })
                    }
                    slotProps={{ htmlInput: { min: 1 } }}
                    sx={{ width: 90 }}
                    margin="none"
                  />
                )}
                {formation.kind === 'arc' && (
                  <TextField
                    size="small"
                    type="number"
                    label={t('editor.sweep')}
                    value={formation.sweep ?? 180}
                    onChange={(e) =>
                      editor.setFormation({ ...formation, sweep: Number(e.target.value) })
                    }
                    sx={{ width: 100 }}
                    margin="none"
                  />
                )}
                <Divider orientation="vertical" flexItem />
                <OptionSwitch
                  checked={autoAssign}
                  onChange={editor.setAutoAssign}
                  label={t('editor.placing.auto')}
                  hint={t('editor.placing.autoHint')}
                />
                <OptionSwitch
                  checked={plannedPaths}
                  onChange={editor.setPlannedPaths}
                  label={t('editor.planner.toggle')}
                  hint={t('editor.planner.toggleHint')}
                />
                {snapSwitch}
                {faceJurySwitch}
              </>
            )}
            {groupTool && selection.length < 2 && (
              <Typography variant="caption" color="text.secondary">
                {t('editor.options.groupHint')}
              </Typography>
            )}
          </>
        }
      </Box>
    </Box>
  )
}
