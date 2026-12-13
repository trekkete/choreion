// Draws playback frames on a 2D canvas for the video/GIF export, with the same model as the live
// canvas (positions, facing, views) but without React/Konva, one frame at a time.
import type { Athlete, PieceDoc, Position, ProjectDocument } from '../api/types'
import { isVisibleIn } from '../domain/rules'
import { buildTracks, facingAt, positionAt } from '../domain/timeline'
import {
  canvasTransform,
  juryLabelRotation,
  juryView,
  rotationForFacing,
  toScreen,
  type View,
} from '../domain/view'
import { choreographyAt } from '../playback/clock'
import type { ViewMode } from '../playback/playbackStore'
import { easeAngle } from './plan'

export interface ExportScene {
  doc: ProjectDocument
  piece: PieceDoc
  pieceIndex: number
  viewMode: ViewMode
  followId: string | null
  freeRotation: number
  smooth: boolean
  showPaths: boolean
  highlightId: string | null
  /** Title band with piece name and step counter. */
  overlay: boolean
  /** Texts of the overlay for a beat (translated by the caller). */
  overlayText: (beat: number) => { title: string; subtitle: string }
  /** Label of the jury side of the field (translated by the caller). */
  juryLabel: string
}

const ATHLETE_RADIUS = 0.42
const BAND = 0.09 // overlay band height, fraction of the frame height
const COLORS = {
  background: '#E9EDF3',
  field: '#F8FAF5',
  border: '#9CA3AF',
  grid: '#D1D5DB',
  axis: '#374151',
  sixMetres: '#DC2626',
  jury: '#DC2626',
  highlight: '#C2410C',
}

/** Creates a stateful renderer: call it with the beat of each frame, in order. */
export function createFrameRenderer(scene: ExportScene) {
  const { doc, piece, pieceIndex } = scene
  const settings = doc.project.settings
  const tracks = buildTracks(doc)
  const visible = doc.athletes.filter((a) => isVisibleIn(a.category, piece))
  let athleteAngle: number | null = null

  return function render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    beat: number,
    frameSeconds: number,
  ) {
    const band = scene.overlay ? Math.round(height * BAND) : 0
    const placed = visible
      .map((athlete) => ({
        athlete,
        position: positionAt(tracks.get(athlete.id), pieceIndex, beat, scene.smooth),
        facing: facingAt(tracks.get(athlete.id), pieceIndex, beat),
      }))
      .filter(
        (x): x is { athlete: Athlete; position: Position; facing: number } => x.position !== null,
      )

    // View, as in the live canvas (D63–D65).
    const jury = juryView(width, height - band, settings.fieldWidth, settings.fieldDepth)
    jury.ay += band
    const followed = placed.find((p) => p.athlete.id === scene.followId) ?? null
    let view: View = jury
    if (scene.viewMode === 'athlete' && followed) {
      const target = rotationForFacing(followed.facing)
      athleteAngle =
        athleteAngle === null || !scene.smooth
          ? target
          : easeAngle(athleteAngle, target, frameSeconds)
      view = {
        scale: Math.max(jury.scale, Math.min(width, height) / 16),
        center: { x: followed.position.x, y: followed.position.y },
        ax: width / 2,
        ay: band + (height - band) * 0.62,
        rotation: athleteAngle,
      }
    } else if (scene.viewMode === 'free') {
      view = {
        ...jury,
        rotation: scene.freeRotation,
        center: followed ? { x: followed.position.x, y: followed.position.y } : jury.center,
      }
    }
    const px = 1 / view.scale // one pixel in metres

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = COLORS.background
    ctx.fillRect(0, 0, width, height)

    // ---------------------------------------------------------------- field (metres)
    ctx.setTransform(...canvasTransform(view))
    const w = settings.fieldWidth
    const d = settings.fieldDepth
    ctx.fillStyle = COLORS.field
    ctx.fillRect(-w / 2, 0, w, d)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (settings.gridVisible && settings.gridSize > 0) {
      ctx.strokeStyle = COLORS.grid
      ctx.lineWidth = px
      ctx.beginPath()
      for (let x = settings.gridSize; x < w / 2; x += settings.gridSize) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, d)
        ctx.moveTo(-x, 0)
        ctx.lineTo(-x, d)
      }
      for (let y = settings.gridSize; y < d; y += settings.gridSize) {
        ctx.moveTo(-w / 2, y)
        ctx.lineTo(w / 2, y)
      }
      ctx.stroke()
    }
    ctx.strokeStyle = COLORS.border
    ctx.lineWidth = 1.5 * px
    ctx.strokeRect(-w / 2, 0, w, d)
    line(ctx, 0, 0, 0, d, COLORS.axis, 1.5 * px)
    line(ctx, -w / 2, d - 6, w / 2, d - 6, COLORS.sixMetres, 2 * px)
    // Jury box (follows the field, text flipped when upside down)
    ctx.strokeStyle = COLORS.jury
    ctx.lineWidth = 1.5 * px
    ctx.strokeRect(-4, -1.6, 8, 1.4)

    if (scene.showPaths) {
      const running = choreographyAt(piece, beat)?.choreography
      for (const m of running?.movements ?? []) {
        const athlete = visible.find((a) => a.id === m.athleteId)
        if (!athlete) continue
        ctx.globalAlpha = 0.45
        ctx.strokeStyle = settings.categoryColors[athlete.category]
        ctx.lineWidth = 2 * px
        ctx.beginPath()
        m.positions.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }

    for (const { athlete, position, facing } of placed) {
      const color = settings.categoryColors[athlete.category]
      const r = (facing * Math.PI) / 180
      const dir = { x: -Math.sin(r), y: -Math.cos(r) }
      const perp = { x: dir.y, y: -dir.x }
      const c = {
        x: position.x + dir.x * (ATHLETE_RADIUS + 0.12),
        y: position.y + dir.y * (ATHLETE_RADIUS + 0.12),
      }
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(c.x + dir.x * 0.22, c.y + dir.y * 0.22)
      ctx.lineTo(c.x - dir.x * 0.11 + perp.x * 0.19, c.y - dir.y * 0.11 + perp.y * 0.19)
      ctx.lineTo(c.x - dir.x * 0.11 - perp.x * 0.19, c.y - dir.y * 0.11 - perp.y * 0.19)
      ctx.closePath()
      ctx.fill()
      if (athlete.id === scene.highlightId) {
        ctx.strokeStyle = COLORS.highlight
        ctx.lineWidth = 3 * px
        ctx.beginPath()
        ctx.arc(position.x, position.y, ATHLETE_RADIUS + 0.28, 0, 2 * Math.PI)
        ctx.stroke()
      }
      ctx.fillStyle = color
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = px
      ctx.beginPath()
      ctx.arc(position.x, position.y, ATHLETE_RADIUS, 0, 2 * Math.PI)
      ctx.fill()
      ctx.stroke()
    }

    // ---------------------------------------------------------------- texts (screen pixels, upright)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${Math.max(9, Math.round(0.52 * view.scale))}px Roboto, sans-serif`
    ctx.fillStyle = '#ffffff'
    for (const { athlete, position } of placed) {
      const s = toScreen(view, position)
      ctx.fillText(athlete.initial, s.x, s.y + 0.5)
    }
    const juryCenter = toScreen(view, { x: 0, y: -0.9 })
    ctx.save()
    ctx.translate(juryCenter.x, juryCenter.y)
    ctx.rotate((-(view.rotation + juryLabelRotation(view.rotation)) * Math.PI) / 180)
    ctx.fillStyle = COLORS.jury
    ctx.font = `${Math.max(9, Math.round(0.75 * view.scale))}px Roboto, sans-serif`
    ctx.fillText(scene.juryLabel, 0, 0)
    ctx.restore()

    if (scene.overlay) {
      const { title, subtitle } = scene.overlayText(beat)
      ctx.fillStyle = 'rgba(31, 78, 154, 0.94)'
      ctx.fillRect(0, 0, width, band)
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'left'
      const maxWidth = width - band * 0.6
      fitText(ctx, title, band * 0.3, band * 0.32, maxWidth, Math.round(band * 0.36), 'bold')
      fitText(ctx, subtitle, band * 0.3, band * 0.72, maxWidth, Math.round(band * 0.3), '')
    }
  }
}

function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

/** Draws a line of text shrinking the font until it fits `maxWidth` (narrow/vertical frames). */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  weight: string,
) {
  let current = size
  ctx.font = `${weight} ${current}px Roboto, sans-serif`
  while (current > 8 && ctx.measureText(text).width > maxWidth) {
    current -= 1
    ctx.font = `${weight} ${current}px Roboto, sans-serif`
  }
  ctx.fillText(text, x, y)
}
