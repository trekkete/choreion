import { Box, Paper } from '@mui/material'
import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Circle, Group, Layer, Line, Rect, Stage, Text, RegularPolygon } from 'react-konva'
import type { Athlete, ChoreographyDoc, PieceDoc, Position, ProjectDocument } from '../api/types'
import { assignTargets, formationPoints } from '../domain/formations'
import {
  arcPath,
  curvePath,
  distance,
  gridLines,
  linePath,
  mirrorPath,
  SIX_METRES,
  snapPoint,
  stillPath,
  translatePath,
  type Point,
} from '../domain/geometry'
import { isVisibleIn } from '../domain/rules'
import { beatCount, beatOfIndex, buildTracks, facingAt, positionAt } from '../domain/timeline'
import {
  angleDelta,
  groupTransform,
  juryLabelRotation,
  juryView,
  normalize,
  panBy,
  rotationForFacing,
  toWorld as screenToWorld,
  uprightRotation,
  zoomAt as zoomView,
  type View,
} from '../domain/view'
import type { ViewMode } from '../playback/playbackStore'
import { useProjectUi } from '../pages/project/projectUi'
import { currentOfPlacing, movementOf, useEditor } from './editorStore'
import {
  editContext,
  fitPath,
  groupEntries,
  withArrivalFacing,
  planMovements,
  positionCount,
  setMovements,
  startOf,
} from './operations'
import { reportPlan } from './planIssues'
import { FormationPlacingBar } from './FormationPlacingBar'
import { notify } from '../components/notifyStore'

interface Props {
  doc: ProjectDocument
  piece: PieceDoc | null
  pieceIndex: number
  choreography: ChoreographyDoc | null
  /** Drawing allowed (edit mode with the lock). */
  editable: boolean
  /** Absolute beat of the piece to display (fractional while playing). */
  beat: number
  /** Fluid movement between steps (false = step by step). */
  smooth?: boolean
  viewMode?: ViewMode
  /** Athlete followed by the athlete view, focused by the free view. */
  followId?: string | null
  freeRotation?: number
  /** Changes when the free view must re-centre on the followed athlete. */
  focusRequest?: number
  /** Paths of the choreography (always shown while editing). */
  showPaths?: boolean
  /** The user's own athlete, emphasised. */
  highlightId?: string | null
}

const ATHLETE_RADIUS = 0.42
const STEP_RADIUS = 0.13
const HIT_RADIUS = 0.8
/** How near a click must be to a place of a formation being placed by hand (#116). */
const PLACE_RADIUS = 1.0
/** Metres visible around the athlete in the athlete view. */
const ATHLETE_VIEW_SPAN = 16

/** Angle easing towards `target` (shortest way) while `animate`, for a smooth athlete view. */
function useSmoothedAngle(target: number, animate: boolean): number {
  const [angle, setAngle] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    if (!animate) {
      current.current = target
      return
    }
    let frame = 0
    const step = () => {
      const delta = angleDelta(current.current, target)
      current.current = Math.abs(delta) < 0.5 ? target : normalize(current.current + delta * 0.15)
      setAngle(current.current)
      if (current.current !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, animate])
  return animate ? angle : target
}

const flat = (points: Point[]) => points.flatMap((p) => [p.x, p.y])

/**
 * Text centred in a box given in metres (#77). Drawn in screen pixels: tiny font sizes in metres
 * are measured differently by each browser (on phones the jury label left its box), and Konva can
 * then centre it vertically in the box.
 */
function BoxedText(props: {
  x: number
  y: number
  width: number
  height: number
  scale: number
  text: string
  fontSize: number
  fill: string
  fontStyle?: string
}) {
  const k = props.scale
  return (
    <Group x={props.x} y={props.y} scaleX={1 / k} scaleY={1 / k}>
      <Text
        width={props.width * k}
        height={props.height * k}
        align="center"
        verticalAlign="middle"
        wrap="none"
        text={props.text}
        fontSize={props.fontSize * k}
        fontStyle={props.fontStyle}
        fontFamily="Roboto, sans-serif"
        fill={props.fill}
      />
    </Group>
  )
}

export function FieldCanvas({
  doc,
  piece,
  pieceIndex,
  choreography,
  editable,
  beat,
  smooth = true,
  viewMode = 'jury',
  followId = null,
  freeRotation = 0,
  focusRequest = 0,
  showPaths = false,
  highlightId = null,
}: Props) {
  const settings = doc.project.settings
  const containerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  // View changed by the user (pan/zoom), valid until the view mode or focus changes.
  const [custom, setCustom] = useState<{ key: string; view: View } | null>(null)
  // Drawing in progress, tied to the context it was started in (athlete, choreography, tool):
  // changing any of them discards it without an effect.
  const [drawing, setDrawing] = useState<{
    key: string
    draft?: Position[]
    clone?: Position[]
    freehand?: Point[]
  }>({
    key: '',
  })
  const [cursor, setCursor] = useState<Point | null>(null)
  const [panning, setPanning] = useState(false)
  const [dragStep, setDragStep] = useState<{ index: number; point: Point } | null>(null)
  const pan = useRef<{ x: number; y: number; moved: number } | null>(null)
  const pinch = useRef<{ distance: number; center: Point } | null>(null)
  const spaceDown = useRef(false)

  const primaryId = useProjectUi((s) => s.athleteId)
  const selectAthlete = useProjectUi((s) => s.selectAthlete)
  const { t } = useTranslation()
  const { tool, snap, group, angle, formation, stepIndex, faceJury } = useEditor()
  const { customFormationId, formationDraft, plannedPaths, setFormationDraft } = useEditor()
  const { autoAssign, placing, setPlacing } = useEditor()
  const { apply, undo, redo, setBeat, toggleGroup, setGroup, setStepIndex } = useEditor()

  // ------------------------------------------------------------------ size & view
  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({
        width: Math.floor(entry.contentRect.width),
        height: Math.floor(entry.contentRect.height),
      })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // ------------------------------------------------------------------ model
  const ctx = useMemo(
    () => (piece && choreography ? editContext(doc, piece.id, choreography.id) : null),
    [doc, piece, choreography],
  )
  const tracks = useMemo(() => ctx?.tracks ?? buildTracks(doc), [ctx, doc])
  const visible = useMemo(
    () => doc.athletes.filter((a) => !piece || isVisibleIn(a.category, piece)),
    [doc.athletes, piece],
  )
  const placed = useMemo(
    () =>
      visible
        .map((athlete) => ({
          athlete,
          position: positionAt(tracks.get(athlete.id), pieceIndex, beat, smooth),
          facing: facingAt(tracks.get(athlete.id), pieceIndex, beat),
        }))
        .filter(
          (x): x is { athlete: Athlete; position: Position; facing: number } => x.position !== null,
        ),
    [visible, tracks, pieceIndex, beat, smooth],
  )
  // ------------------------------------------------------------------ view
  const jury = useMemo(
    () => juryView(size.width, size.height, settings.fieldWidth, settings.fieldDepth),
    [size, settings.fieldWidth, settings.fieldDepth],
  )
  const followed = placed.find((x) => x.athlete.id === followId) ?? null
  const athleteMode = viewMode === 'athlete' && followed !== null
  const targetRotation = athleteMode ? rotationForFacing(followed.facing) : 0
  const athleteRotation = useSmoothedAngle(targetRotation, athleteMode && smooth)
  const viewKey = `${viewMode}|${focusRequest}|${followId}`
  const userView = custom?.key === viewKey ? custom.view : null
  const setUserView = (next: View | null) => setCustom(next ? { key: viewKey, view: next } : null)
  let view: View
  if (athleteMode) {
    const span = Math.min(size.width, size.height) / ATHLETE_VIEW_SPAN
    view = {
      scale: userView?.scale ?? Math.max(jury.scale, span),
      center: { x: followed.position.x, y: followed.position.y },
      ax: size.width / 2,
      ay: size.height * 0.62,
      rotation: athleteRotation,
    }
  } else if (viewMode === 'free') {
    const base = userView ?? {
      ...jury,
      center: followed ? { x: followed.position.x, y: followed.position.y } : jury.center,
    }
    view = { ...base, rotation: freeRotation }
  } else {
    view = userView ?? jury
  }
  const minScale = jury.scale * 0.5
  const maxScale = jury.scale * 25
  const toWorld = (px: number, py: number): Point => screenToWorld(view, px, py)
  const upright = uprightRotation(view)

  const primary = visible.find((a) => a.id === primaryId) ?? null
  const canDraw = editable && ctx !== null && primary !== null
  const start = canDraw ? startOf(ctx, primary.id) : null
  const count = canDraw ? positionCount(ctx, primary) : 0
  const primaryPath = canDraw ? movementOf(ctx.doc, ctx.choreography.id, primary.id) : null

  const drawingKey = `${primaryId}|${choreography?.id}|${tool}`
  const current = drawing.key === drawingKey ? drawing : { key: drawingKey }
  const draft = current.draft ?? null
  const cloneSource = current.clone ?? null
  const freehand = current.freehand ?? null
  const setDraft = (value: Position[] | null) =>
    setDrawing({ key: drawingKey, draft: value ?? undefined })
  const setCloneSource = (value: Position[] | null) =>
    setDrawing({ key: drawingKey, clone: value ?? undefined })
  const setFreehand = (value: Point[] | null) =>
    setDrawing({ key: drawingKey, freehand: value ?? undefined })

  const snapIf = (p: Point) => (snap ? snapPoint(p, settings.snapStep) : p)

  // ------------------------------------------------------------------ commits
  const commit = (path: Position[], label: string, withGroup = true) => {
    if (!ctx || !primary) return
    const fittedPath = fitPath(ctx, primary.id, path)
    if (!fittedPath) return
    const entries = withGroup
      ? groupEntries(ctx, primary.id, fittedPath, group)
      : [{ athleteId: primary.id, positions: fittedPath }]
    apply(setMovements(ctx, withArrivalFacing(entries, faceJury), label))
    setDraft(null)
    setCloneSource(null)
  }

  const members = (): Athlete[] => {
    if (!primary) return []
    return [primary, ...visible.filter((a) => group.includes(a.id) && a.id !== primary.id)]
  }

  const athleteAt = (w: Point): Athlete | null => {
    let best: { athlete: Athlete; d: number } | null = null
    for (const { athlete, position } of placed) {
      const d = distance(w, position)
      if (d < HIT_RADIUS && (!best || d < best.d)) best = { athlete, d }
    }
    return best?.athlete ?? null
  }

  /** Athlete (other than the primary) whose movement in this choreography passes near `w`. */
  const moverAt = (w: Point): { athleteId: string; positions: Position[] } | null => {
    if (!choreography) return null
    let best: { athleteId: string; positions: Position[]; d: number } | null = null
    for (const m of choreography.movements) {
      if (m.athleteId === primaryId) continue
      for (const p of m.positions) {
        const d = distance(w, p)
        if (d < HIT_RADIUS && (!best || d < best.d)) best = { ...m, d }
      }
    }
    if (best) return best
    const hit = athleteAt(w)
    const own =
      hit && choreography.movements.find((m) => m.athleteId === hit.id && hit.id !== primaryId)
    return own ?? null
  }

  /** Moves `ids` (in order) to `targets[assignment[i]]`, along regulation paths if enabled. */
  const placeFormation = (targets: Point[], assignment: number[], ids: string[]) => {
    if (!ctx) return
    const list = ids
      .map((id, i) => ({ id, s: startOf(ctx, id), target: targets[assignment[i]] }))
      .filter((x) => x.s !== null && x.target)
    if (plannedPaths) {
      const { entries, issues } = planMovements(
        ctx,
        list.map((x) => ({ athleteId: x.id, start: x.s!.point, end: x.target })),
        visible.map((a) => a.id),
      )
      apply(setMovements(ctx, withArrivalFacing(entries, faceJury), 'formation'))
      reportPlan(t, doc.athletes, issues, entries.length)
      return
    }
    const entries = list.flatMap((x) => {
      const athlete = doc.athletes.find((a) => a.id === x.id)
      return athlete
        ? [
            {
              athleteId: x.id,
              positions: linePath(x.s!.point, x.target, positionCount(ctx, athlete)),
            },
          ]
        : []
    })
    apply(setMovements(ctx, withArrivalFacing(entries, faceJury), 'formation'))
  }

  // Every place chosen (by clicks or "the rest automatically"): build the paths.
  useEffect(() => {
    if (!placing || currentOfPlacing(placing) !== null) return
    placeFormation(
      placing.targets,
      placing.order.map((id) => placing.assigned[id]),
      placing.order,
    )
    setPlacing(null)
  })

  const handleClick = (raw: Point, modifiers: { shift: boolean }) => {
    // Placing a formation by hand (#116): the click chooses the place of the athlete asked.
    if (editable && tool === 'formation' && placing) {
      const current = currentOfPlacing(placing)
      const taken = new Set(Object.values(placing.assigned))
      let best: { index: number; d: number } | null = null
      placing.targets.forEach((p, index) => {
        const d = distance(raw, p)
        if (!taken.has(index) && d < PLACE_RADIUS && (!best || d < best.d)) best = { index, d }
      })
      if (current && best)
        setPlacing({
          ...placing,
          assigned: { ...placing.assigned, [current]: (best as { index: number }).index },
        })
      return
    }
    const w = snapIf(raw)
    // Drawing a custom formation (#101): every click is a place.
    if (editable && tool === 'formation' && formationDraft) {
      setFormationDraft([...formationDraft, w])
      return
    }
    const hit = athleteAt(raw)
    if (modifiers.shift && hit) {
      if (hit.id !== primaryId) toggleGroup(hit.id)
      return
    }
    if (tool === 'select' || !canDraw) {
      if (hit) {
        selectAthlete(hit.id)
        setGroup([])
      }
      return
    }
    if (!ctx || !primary) return
    switch (tool) {
      case 'steps': {
        const base = draft ?? (start ? [start.point] : [])
        const next = [...base, w]
        if (next.length >= count) commit(next.slice(0, count), 'steps')
        else setDraft(next)
        break
      }
      case 'line': {
        const from = start?.point ?? draft?.[0]
        if (!from) setDraft([w])
        else commit(linePath(from, w, count), 'line')
        break
      }
      case 'curve': {
        const base = draft ?? (start ? [start.point] : [])
        if (base.length === 0) setDraft([w])
        else if (base.length === 1) setDraft([base[0], w])
        else commit(curvePath(base[0], w, base[1], count), 'curve')
        break
      }
      case 'clone':
      case 'mirror': {
        if (cloneSource) {
          // Second click: where the copied movement starts (athlete not placed yet).
          commit(
            translatePath(cloneSource, w.x - cloneSource[0].x, w.y - cloneSource[0].y),
            tool,
            false,
          )
          break
        }
        const source = moverAt(raw)
        if (!source) break
        const shape = tool === 'mirror' ? mirrorPath(source.positions) : source.positions
        if (start)
          commit(
            translatePath(shape, start.point.x - shape[0].x, start.point.y - shape[0].y),
            tool,
            false,
          )
        else if (tool === 'mirror') commit(shape, tool, false)
        else setCloneSource(shape)
        break
      }
      case 'rotate': {
        const entries = members()
          .map((a) => ({ a, s: startOf(ctx, a.id) }))
          .filter((x) => x.s !== null)
          .map(({ a, s }) => ({
            athleteId: a.id,
            positions: arcPath(s!.point, w, angle, positionCount(ctx, a)),
          }))
        apply(setMovements(ctx, withArrivalFacing(entries, faceJury), 'rotate'))
        break
      }
      case 'formation': {
        const list = members()
          .map((a) => ({ a, s: startOf(ctx, a.id) }))
          .filter((x) => x.s !== null)
        const custom =
          formation.kind === 'custom'
            ? settings.customFormations?.find((f) => f.id === customFormationId)
            : undefined
        if (formation.kind === 'custom' && !custom) {
          notify(t('editor.customFormation.choose'), 'warning')
          break
        }
        const targets = formationPoints(
          { ...formation, center: w, points: custom?.points },
          list.length,
        ).map(snapIf)
        if (targets.length < list.length) {
          notify(
            t('editor.customFormation.tooFew', { places: targets.length, count: list.length }),
            'warning',
          )
          break
        }
        if (!autoAssign) {
          // The editor chooses the place of each athlete (#116): show the places, ask one by one.
          setPlacing({ targets, order: list.map((x) => x.a.id), assigned: {} })
          break
        }
        placeFormation(
          targets,
          assignTargets(
            list.map((x) => x.s!.point),
            targets,
          ),
          list.map((x) => x.a.id),
        )
        break
      }
      default:
        break
    }
  }

  // ------------------------------------------------------------------ keyboard
  // Re-registered on every render so the handlers always see the current drawing state.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key === ' ') spaceDown.current = true
      if (editable && choreography && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault()
        const delta = event.key === 'ArrowRight' ? 1 : -1
        setBeat(Math.min(beatCount(choreography), Math.max(0, useEditor.getState().beat + delta)))
        return
      }
      if (!editable) return
      const mod = event.ctrlKey || event.metaKey
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      } else if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redo()
      } else if (event.key === 'Escape') {
        setPlacing(null)
        setDraft(null)
        setCloneSource(null)
        setFreehand(null)
      } else if (event.key === 'Backspace' && draft) {
        event.preventDefault()
        setDraft(draft.length > 1 ? draft.slice(0, -1) : null)
      } else if (event.key === 'Enter' && tool === 'steps' && canDraw) {
        // Finish early: the athlete stays on the last point for the remaining steps.
        const base = draft ?? (start ? [start.point] : [])
        if (base.length > 0) {
          const last = base[base.length - 1]
          commit([...base, ...stillPath(last, count - base.length)].slice(0, count), 'steps')
        }
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ') spaceDown.current = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  })

  // ------------------------------------------------------------------ pointer
  const pointer = () => stageRef.current?.getPointerPosition() ?? null

  const onMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const p = pointer()
    if (!p) return
    const onBackground = e.target === e.target.getStage() || e.target.name() === 'background'
    const wantsPan =
      e.evt.button === 1 ||
      e.evt.button === 2 ||
      spaceDown.current ||
      (e.evt.button === 0 && onBackground && (tool === 'select' || !canDraw))
    if (wantsPan) {
      pan.current = { x: p.x, y: p.y, moved: 0 }
      setPanning(true)
      return
    }
    if (canDraw && tool === 'freehand' && e.evt.button === 0) {
      const w = toWorld(p.x, p.y)
      setFreehand([start?.point ?? w, w])
    }
  }

  const onMouseMove = () => {
    const p = pointer()
    if (!p) return
    if (pan.current) {
      const dx = p.x - pan.current.x
      const dy = p.y - pan.current.y
      pan.current = { x: p.x, y: p.y, moved: pan.current.moved + Math.abs(dx) + Math.abs(dy) }
      if (!athleteMode) setUserView(panBy(view, dx, dy))
      return
    }
    const w = toWorld(p.x, p.y)
    if (freehand) {
      const last = freehand[freehand.length - 1]
      if (distance(last, w) > 0.1) setFreehand([...freehand, w])
      return
    }
    if (canDraw && tool !== 'select') setCursor(snapIf(w))
  }

  const onMouseUp = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const p = pointer()
    if (pan.current) {
      const moved = pan.current.moved
      pan.current = null
      setPanning(false)
      if (moved < 4 && p && e.evt.button === 0)
        handleClick(toWorld(p.x, p.y), { shift: e.evt.shiftKey })
      return
    }
    if (freehand && p) {
      const end = snapIf(toWorld(p.x, p.y))
      const path = [...freehand, end]
      setFreehand(null)
      if (path.length >= 2 && distance(path[0], end) + path.length > 2) commit(path, 'freehand')
      return
    }
    if (p && e.evt.button === 0 && e.target.name() !== 'step')
      handleClick(toWorld(p.x, p.y), { shift: e.evt.shiftKey })
  }

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()
    const p = pointer()
    if (!p) return
    const factor = e.evt.deltaY < 0 ? 1.12 : 1 / 1.12
    zoomAt(p, factor)
  }

  const zoomAt = (p: Point, factor: number) => {
    setUserView(zoomView(view, p.x, p.y, factor, minScale, maxScale))
  }

  const onTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const touches = e.evt.touches
    if (touches.length === 2) {
      e.evt.preventDefault()
      const rect = containerRef.current!.getBoundingClientRect()
      const a = { x: touches[0].clientX - rect.left, y: touches[0].clientY - rect.top }
      const b = { x: touches[1].clientX - rect.left, y: touches[1].clientY - rect.top }
      const d = distance(a, b)
      const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      if (pinch.current) {
        const factor = d / pinch.current.distance
        const zoomed = zoomView(view, center.x, center.y, factor, minScale, maxScale)
        const dx = center.x - pinch.current.center.x
        const dy = center.y - pinch.current.center.y
        setUserView(athleteMode ? zoomed : panBy(zoomed, dx, dy))
      }
      pinch.current = { distance: d, center }
    } else if (touches.length === 1) {
      const p = pointer()
      if (!p) return
      if (pan.current) {
        if (!athleteMode) setUserView(panBy(view, p.x - pan.current.x, p.y - pan.current.y))
      }
      pan.current = { x: p.x, y: p.y, moved: 0 }
    }
  }

  const onTouchEnd = () => {
    pinch.current = null
    pan.current = null
  }

  // ------------------------------------------------------------------ rendering helpers
  const color = (a: Athlete) => settings.categoryColors[a.category]
  const athleteById = useMemo(() => new Map(doc.athletes.map((a) => [a.id, a])), [doc.athletes])
  const visibleIds = useMemo(() => new Set(visible.map((a) => a.id)), [visible])
  const movements =
    editable || showPaths
      ? (choreography?.movements ?? []).filter((m) => visibleIds.has(m.athleteId))
      : []

  const shownPrimaryPath =
    primaryPath && dragStep
      ? primaryPath.map((p, i) => (i === dragStep.index ? { ...p, ...dragStep.point } : p))
      : primaryPath

  // Preview of the drawing tool under the cursor.
  let preview: Point[] | null = null
  if (canDraw && cursor) {
    if (tool === 'line' && (start || draft))
      preview = linePath(start?.point ?? draft![0], cursor, count)
    if (tool === 'steps') {
      const base = draft ?? (start ? [start.point] : [])
      if (base.length > 0) preview = [base[base.length - 1], cursor]
    }
    if (tool === 'curve') {
      const base = draft ?? (start ? [start.point] : [])
      if (base.length === 2) preview = curvePath(base[0], cursor, base[1], count)
      else if (base.length === 1) preview = linePath(base[0], cursor, count)
    }
  }

  const gridSegments: number[][] = []
  if (settings.gridVisible) {
    const { xs, ys } = gridLines(settings.fieldWidth, settings.fieldDepth, settings.gridSize)
    for (const x of xs) gridSegments.push([x, 0, x, settings.fieldDepth])
    for (const y of ys) gridSegments.push([-settings.fieldWidth / 2, y, settings.fieldWidth / 2, y])
  }
  const sixMetres = settings.fieldDepth - SIX_METRES

  const cursorStyle = panning ? 'grabbing' : canDraw && tool !== 'select' ? 'crosshair' : 'grab'

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative',
        flex: { xs: 'none', md: 1 },
        height: { xs: '58vh', md: 'auto' },
        minHeight: 280,
        bgcolor: '#E9EDF3',
        borderRadius: 1,
        overflow: 'hidden',
        cursor: cursorStyle,
      }}
      onContextMenu={(e) => e.preventDefault()}
      data-testid="field-canvas"
    >
      {placing && ctx && (
        // Over the field, so that nothing moves while the places are chosen (#116).
        <Paper
          elevation={3}
          sx={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2,
            px: 1.5,
            py: 0.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            maxWidth: 'calc(100% - 16px)',
            flexWrap: 'wrap',
          }}
        >
          <FormationPlacingBar
            athletes={doc.athletes}
            startOf={(id) => startOf(ctx, id)?.point ?? null}
          />
        </Paper>
      )}
      {size.width > 0 && size.height > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={() => setCursor(null)}
          onWheel={onWheel}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onDblClick={() => setUserView(null)}
        >
          <Layer>
            <Group {...groupTransform(view)}>
              {/* Field */}
              <Rect
                name="background"
                x={-settings.fieldWidth / 2}
                y={0}
                width={settings.fieldWidth}
                height={settings.fieldDepth}
                fill="#F8FAF5"
                stroke="#9CA3AF"
                strokeWidth={1.5}
                strokeScaleEnabled={false}
              />
              {gridSegments.map((points, i) => (
                <Line
                  key={i}
                  points={points}
                  stroke="#D1D5DB"
                  strokeWidth={1}
                  strokeScaleEnabled={false}
                  listening={false}
                />
              ))}
              <Line
                points={[0, 0, 0, settings.fieldDepth]}
                stroke="#374151"
                strokeWidth={1.5}
                strokeScaleEnabled={false}
                listening={false}
              />
              <Line
                points={[-settings.fieldWidth / 2, sixMetres, settings.fieldWidth / 2, sixMetres]}
                stroke="#DC2626"
                strokeWidth={2}
                strokeScaleEnabled={false}
                listening={false}
              />
              {/* Jury box: rotates with the field, flipped only when it would read upside down */}
              <Group
                x={0}
                y={-0.9}
                scaleY={-1}
                rotation={juryLabelRotation(view.rotation)}
                listening={false}
              >
                <Rect
                  x={-4}
                  y={-0.7}
                  width={8}
                  height={1.4}
                  stroke="#DC2626"
                  strokeWidth={1.5}
                  strokeScaleEnabled={false}
                  cornerRadius={0.2}
                />
                <BoxedText
                  x={-4}
                  y={-0.7}
                  width={8}
                  height={1.4}
                  scale={view.scale}
                  text={t('field.jury')}
                  fontSize={0.75}
                  fill="#DC2626"
                />
              </Group>

              {/* Paths of the choreography */}
              {movements.map((m) => {
                const athlete = athleteById.get(m.athleteId)
                if (!athlete) return null
                const isPrimary = m.athleteId === primaryId
                const inGroup = group.includes(m.athleteId)
                const path = isPrimary && shownPrimaryPath ? shownPrimaryPath : m.positions
                return (
                  <Line
                    key={m.athleteId}
                    points={flat(path)}
                    stroke={color(athlete)}
                    strokeWidth={isPrimary ? 3 : inGroup ? 2.5 : 1.5}
                    strokeScaleEnabled={false}
                    opacity={isPrimary ? 1 : inGroup ? 0.85 : 0.4}
                    lineJoin="round"
                    lineCap="round"
                    listening={false}
                  />
                )
              })}
              {/* Steps of the primary athlete (draggable with the select tool) */}
              {canDraw &&
                shownPrimaryPath?.map((p, index) => {
                  const lockedStart = index === 0 && start?.locked
                  const selected = stepIndex === index
                  return (
                    <Circle
                      key={index}
                      name="step"
                      x={p.x}
                      y={p.y}
                      radius={
                        (tool === 'select' ? STEP_RADIUS * 1.5 : STEP_RADIUS) * (selected ? 1.5 : 1)
                      }
                      hitStrokeWidth={14}
                      fill={selected ? '#1F4E9A' : '#fff'}
                      stroke="#1F4E9A"
                      strokeWidth={1.5}
                      strokeScaleEnabled={false}
                      draggable={tool === 'select' && !lockedStart}
                      onClick={(e) => {
                        if (tool !== 'select') return
                        e.cancelBubble = true
                        setStepIndex(index)
                        if (primary && ctx) setBeat(beatOfIndex(paceOf(ctx, primary), index))
                      }}
                      onDragMove={(e) =>
                        setDragStep({ index, point: { x: e.target.x(), y: e.target.y() } })
                      }
                      onDragEnd={(e) => {
                        const point = snapIf({ x: e.target.x(), y: e.target.y() })
                        e.target.position({ x: p.x, y: p.y })
                        setDragStep(null)
                        if (!primaryPath || !ctx || !primary) return
                        const updated = primaryPath.map((q, i) =>
                          i === index ? { ...q, x: point.x, y: point.y } : q,
                        )
                        apply(
                          setMovements(
                            ctx,
                            [{ athleteId: primary.id, positions: updated }],
                            'move step',
                          ),
                        )
                      }}
                    />
                  )
                })}
              {/* Start of the primary athlete */}
              {canDraw && start && (
                <Circle
                  x={start.point.x}
                  y={start.point.y}
                  radius={ATHLETE_RADIUS + 0.15}
                  stroke="#1F4E9A"
                  dash={[4, 3]}
                  strokeWidth={1.5}
                  strokeScaleEnabled={false}
                  listening={false}
                />
              )}

              {/* Athletes at the current beat */}
              {placed.map(({ athlete, position, facing }) => {
                const isPrimary = athlete.id === primaryId && editable
                const inGroup = group.includes(athlete.id) && editable
                const mine = athlete.id === highlightId
                return (
                  <Group key={athlete.id} x={position.x} y={position.y} listening={false}>
                    {mine && (
                      <Circle
                        radius={ATHLETE_RADIUS + 0.28}
                        stroke="#C2410C"
                        strokeWidth={3}
                        strokeScaleEnabled={false}
                      />
                    )}
                    <RegularPolygon
                      sides={3}
                      radius={0.22}
                      x={-Math.sin((facing * Math.PI) / 180) * (ATHLETE_RADIUS + 0.12)}
                      y={-Math.cos((facing * Math.PI) / 180) * (ATHLETE_RADIUS + 0.12)}
                      rotation={-facing}
                      fill={color(athlete)}
                    />
                    <Circle
                      radius={ATHLETE_RADIUS}
                      fill={color(athlete)}
                      stroke={isPrimary ? '#0B2A5B' : inGroup ? '#1F4E9A' : '#ffffff'}
                      strokeWidth={isPrimary ? 3 : inGroup ? 2.5 : 1}
                      dash={inGroup && !isPrimary ? [3, 2] : undefined}
                      strokeScaleEnabled={false}
                    />
                    <Group scaleY={-1} rotation={upright}>
                      <BoxedText
                        x={-0.6}
                        y={-0.6}
                        width={1.2}
                        height={1.2}
                        scale={view.scale}
                        text={athlete.initial}
                        fontSize={0.52}
                        fontStyle="bold"
                        fill="#fff"
                      />
                    </Group>
                  </Group>
                )
              })}

              {/* Formation being placed by hand (#116): free places, chosen ones, athlete asked */}
              {placing &&
                (() => {
                  const owner = new Map(
                    Object.entries(placing.assigned).map(([id, index]) => [index, id]),
                  )
                  const current = currentOfPlacing(placing)
                  const here = placed.find((x) => x.athlete.id === current)
                  return (
                    <>
                      {here && (
                        <Circle
                          x={here.position.x}
                          y={here.position.y}
                          radius={0.75}
                          stroke="#7B1FA2"
                          strokeWidth={3}
                          strokeScaleEnabled={false}
                          dash={[6, 4]}
                          listening={false}
                        />
                      )}
                      {placing.targets.map((p, index) => {
                        const athlete = doc.athletes.find((a) => a.id === owner.get(index))
                        return (
                          <Group key={`pl${index}`} x={p.x} y={p.y} listening={false}>
                            <Circle
                              radius={0.42}
                              stroke="#7B1FA2"
                              strokeWidth={2}
                              strokeScaleEnabled={false}
                              dash={athlete ? undefined : [4, 3]}
                              fill={athlete ? settings.categoryColors[athlete.category] : undefined}
                              opacity={athlete ? 0.85 : 1}
                            />
                            {athlete && (
                              <Text
                                text={athlete.initial}
                                fontSize={0.45}
                                fill="#fff"
                                align="center"
                                verticalAlign="middle"
                                width={0.9}
                                height={0.9}
                                offsetX={0.45}
                                offsetY={0.45}
                                rotation={-upright}
                              />
                            )}
                          </Group>
                        )
                      })}
                    </>
                  )
                })()}

              {/* Custom formation being drawn (#101) */}
              {formationDraft?.map((p, i) => (
                <Group key={`fd${i}`} x={p.x} y={p.y} listening={false}>
                  <Circle
                    radius={0.35}
                    stroke="#7B1FA2"
                    strokeWidth={2}
                    strokeScaleEnabled={false}
                  />
                  <Text
                    text={String(i + 1)}
                    fontSize={0.4}
                    fill="#7B1FA2"
                    offsetX={0.12}
                    offsetY={-0.4}
                    rotation={-upright}
                  />
                </Group>
              ))}

              {/* Drawing in progress */}
              {draft && (
                <>
                  <Line
                    points={flat(draft)}
                    stroke="#1F4E9A"
                    strokeWidth={2}
                    dash={[6, 4]}
                    strokeScaleEnabled={false}
                    listening={false}
                  />
                  {draft.map((p, i) => (
                    <Circle
                      key={i}
                      x={p.x}
                      y={p.y}
                      radius={STEP_RADIUS}
                      fill="#1F4E9A"
                      listening={false}
                    />
                  ))}
                </>
              )}
              {preview && (
                <>
                  <Line
                    points={flat(preview)}
                    stroke="#1F4E9A"
                    strokeWidth={1.5}
                    dash={[4, 4]}
                    opacity={0.7}
                    strokeScaleEnabled={false}
                    listening={false}
                  />
                  {preview.length > 2 &&
                    preview.map((p, i) => (
                      <Circle
                        key={i}
                        x={p.x}
                        y={p.y}
                        radius={STEP_RADIUS * 0.7}
                        fill="#1F4E9A"
                        opacity={0.5}
                        listening={false}
                      />
                    ))}
                </>
              )}
              {freehand && (
                <Line
                  points={flat(freehand)}
                  stroke="#1F4E9A"
                  strokeWidth={2}
                  strokeScaleEnabled={false}
                  listening={false}
                />
              )}
              {cursor && canDraw && tool !== 'select' && (
                <Circle x={cursor.x} y={cursor.y} radius={0.08} fill="#1F4E9A" listening={false} />
              )}
            </Group>
          </Layer>
        </Stage>
      )}
    </Box>
  )
}

function paceOf(ctx: NonNullable<ReturnType<typeof editContext>>, athlete: Athlete) {
  switch (athlete.category) {
    case 'WIND':
      return ctx.choreography.windPace
    case 'PERCUSSION':
      return ctx.choreography.percussionPace
    case 'FLAG_BEARER':
      return ctx.choreography.flagBearerPace
  }
}
