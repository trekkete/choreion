import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import MovieIcon from '@mui/icons-material/Movie'
import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RotateLeftIcon from '@mui/icons-material/RotateLeft'
import RotateRightIcon from '@mui/icons-material/RotateRight'
import StopIcon from '@mui/icons-material/Stop'
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  MenuItem,
  Slider,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Athlete, ChoreographyDoc, PieceDoc, ProjectDocument } from '../api/types'
import { ExportDialog } from '../export/ExportDialog'
import { STACCO_LEAD_BEATS } from '../domain/audioSync'
import { hasDrafts, isVisibleIn } from '../domain/rules'
import { beatToSeconds } from '../domain/tempo'
import { choreographyAt, formatTime, scopeRange, slowStepAt, type Scope } from './clock'
import { usePlayback, type ViewMode } from './playbackStore'
import { usePieceAudio } from './usePieceAudio'
import { usePlaybackClock } from './usePlaybackClock'
import { HelpLink } from '../help/HelpLink'

interface Props {
  piece: PieceDoc
  choreography: ChoreographyDoc | null
  athletes: Athlete[]
  /** Needed by the video/GIF export (omit to hide it). */
  doc?: ProjectDocument
  pieceIndex?: number
  highlightId?: string | null
}

const SPEEDS = [0.5, 0.75, 1, 1.5, 2]

/** Play/pause, stop, step counter, speed, fluid/step-by-step, scope and view controls. */
export function PlaybackBar({
  piece,
  choreography,
  athletes,
  doc,
  pieceIndex = 0,
  highlightId = null,
}: Props) {
  const { t } = useTranslation()
  const [exporting, setExporting] = useState(false)
  // Phones: the controls go in ordered, centred rows (#72); desktop keeps the two-row layout.
  const compact = useMediaQuery('(max-width: 599.95px)')
  const pb = usePlayback()
  const hasAudio = !!piece.audio && !!doc
  const [audioOn, setAudioOn] = useState(true)
  const audio = usePieceAudio(doc?.project.id, piece, hasAudio && audioOn, pb.playing, pb.speed)
  const [scopeStart, end] = scopeRange(piece, choreography, pb.scope)
  // With the audio, the whole piece starts with the stacco: athletes still until slow step 1.
  const start = audio && pb.scope === 'piece' ? scopeStart - STACCO_LEAD_BEATS : scopeStart
  usePlaybackClock(piece, end, audio)

  const beat = Math.min(Math.max(pb.beat, start), end)
  const running = choreographyAt(piece, beat)
  const visible = athletes
    .filter((a) => isVisibleIn(a.category, piece))
    .sort((a, b) => a.category.localeCompare(b.category) || a.sortOrder - b.sortOrder)

  const togglePlay = () => {
    if (pb.playing) {
      pb.pause()
      return
    }
    // Restart from the beginning of the scope when outside it or at its end.
    if (pb.beat >= end || pb.beat < start) pb.setBeat(start)
    pb.play()
  }
  const step = (delta: number) => {
    pb.pause()
    pb.setBeat(Math.min(end, Math.max(start, Math.round(beat) + delta)))
  }
  const cycleAthlete = (delta: number) => {
    if (visible.length === 0) return
    const index = visible.findIndex((a) => a.id === pb.athleteId)
    pb.setAthlete(visible[(index + delta + visible.length) % visible.length].id)
  }

  // Keyboard: Space play/pause, arrows step by step.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
      if (event.key === ' ') {
        event.preventDefault()
        togglePlay()
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        step(event.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const seconds = Math.max(0, beatToSeconds(piece, beat))

  const transport = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <Tooltip title={pb.playing ? t('playback.pause') : t('playback.play')}>
        <IconButton
          color="primary"
          onClick={togglePlay}
          aria-label={pb.playing ? t('playback.pause') : t('playback.play')}
        >
          {pb.playing ? <PauseIcon /> : <PlayArrowIcon />}
        </IconButton>
      </Tooltip>
      <Tooltip title={t('playback.stop')}>
        <IconButton onClick={() => pb.stop(start)} aria-label={t('playback.stop')}>
          <StopIcon />
        </IconButton>
      </Tooltip>
      <IconButton size="small" onClick={() => step(-1)} aria-label={t('editor.previous')}>
        <ChevronLeftIcon fontSize="small" />
      </IconButton>
      <Slider
        size="small"
        min={start}
        max={end}
        step={1}
        value={beat}
        onChange={(_, v) => {
          pb.pause()
          pb.setBeat(v as number)
        }}
        sx={{ flex: 1, mx: 1, minWidth: compact ? 60 : 100 }}
        aria-label={t('editor.step')}
      />
      <IconButton size="small" onClick={() => step(1)} aria-label={t('editor.next')}>
        <ChevronRightIcon fontSize="small" />
      </IconButton>
    </Box>
  )

  const counter = (
    <Typography
      variant="body2"
      sx={{
        fontVariantNumeric: 'tabular-nums',
        minWidth: compact ? 0 : 230,
        textAlign: compact ? 'center' : 'left',
      }}
      data-testid="playback-counter"
    >
      {t('playback.counter', {
        slow: slowStepAt(beat),
        fast: Math.floor(beat),
        time: formatTime(seconds),
      })}{' '}
      ·{' '}
      {beat < 0
        ? t('playback.staccoLabel')
        : running
          ? t('playback.running', { number: running.number, name: running.choreography.name })
          : t('playback.pauseLabel')}
    </Typography>
  )

  const scopeToggle = (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={pb.scope}
      onChange={(_, v: Scope | null) => v && pb.setScope(v)}
    >
      <ToggleButton value="piece">{t('playback.scope.piece')}</ToggleButton>
      <ToggleButton value="choreography" disabled={!choreography}>
        {t('playback.scope.choreography')}
      </ToggleButton>
    </ToggleButtonGroup>
  )

  const speedSelect = (
    <TextField
      select
      size="small"
      margin="none"
      label={t('playback.speed')}
      value={pb.speed}
      onChange={(e) => pb.setSpeed(Number(e.target.value))}
      sx={{ width: 90 }}
    >
      {SPEEDS.map((s) => (
        <MenuItem key={s} value={s}>
          {s}×
        </MenuItem>
      ))}
    </TextField>
  )

  const switches = (
    <>
      <FormControlLabel
        control={
          <Switch
            size="small"
            checked={pb.smooth}
            onChange={(e) => pb.setSmooth(e.target.checked)}
          />
        }
        label={t('playback.smooth')}
      />
      {hasAudio && (
        <FormControlLabel
          control={
            <Switch size="small" checked={audioOn} onChange={(e) => setAudioOn(e.target.checked)} />
          }
          label={audioOn && !audio ? t('playback.audioLoading') : t('playback.audio')}
        />
      )}
      <FormControlLabel
        control={
          <Switch
            size="small"
            checked={pb.showPaths}
            onChange={(e) => pb.setShowPaths(e.target.checked)}
          />
        }
        label={t('playback.paths')}
      />
      <HelpLink topic="playback" />
    </>
  )

  const viewToggle = (
    <ToggleButtonGroup
      size="small"
      exclusive
      fullWidth={compact}
      value={pb.view}
      onChange={(_, v: ViewMode | null) => v && pb.setView(v)}
    >
      <ToggleButton value="jury">{t('playback.views.jury')}</ToggleButton>
      <ToggleButton value="athlete" disabled={visible.length === 0}>
        {t('playback.views.athlete')}
      </ToggleButton>
      <ToggleButton value="free">{t('playback.views.free')}</ToggleButton>
    </ToggleButtonGroup>
  )

  // Arrows and the athlete list stay together, on one line.
  const athletePicker = pb.view !== 'jury' && (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'nowrap', minWidth: 0 }}>
      <IconButton
        size="small"
        onClick={() => cycleAthlete(-1)}
        aria-label={t('playback.previousAthlete')}
      >
        <ChevronLeftIcon fontSize="small" />
      </IconButton>
      <TextField
        select
        size="small"
        margin="none"
        label={t('playback.athlete')}
        value={visible.some((a) => a.id === pb.athleteId) ? pb.athleteId : ''}
        onChange={(e) => pb.setAthlete(e.target.value || null)}
        sx={compact ? { flex: 1, minWidth: 0 } : { width: 200 }}
      >
        {pb.view === 'free' && <MenuItem value="">{t('common.none')}</MenuItem>}
        {visible.map((a) => (
          <MenuItem key={a.id} value={a.id}>
            {a.initial} · {a.name}
          </MenuItem>
        ))}
      </TextField>
      <IconButton
        size="small"
        onClick={() => cycleAthlete(1)}
        aria-label={t('playback.nextAthlete')}
      >
        <ChevronRightIcon fontSize="small" />
      </IconButton>
    </Box>
  )

  const rotation = pb.view === 'free' && (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
      <Tooltip title={t('playback.rotateLeft')}>
        <IconButton
          size="small"
          onClick={() => pb.rotate(15)}
          aria-label={t('playback.rotateLeft')}
        >
          <RotateLeftIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Typography variant="caption" sx={{ minWidth: 32, textAlign: 'center' }}>
        {pb.freeRotation}°
      </Typography>
      <Tooltip title={t('playback.rotateRight')}>
        <IconButton
          size="small"
          onClick={() => pb.rotate(-15)}
          aria-label={t('playback.rotateRight')}
        >
          <RotateRightIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  )

  // Drafts are not exported (#108): publish them first.
  const withDrafts = hasDrafts(piece)
  const exportButton = doc && (
    <Tooltip title={withDrafts ? t('project.drafts.noExport') : ''}>
      <span>
        <Button
          size="small"
          startIcon={<MovieIcon />}
          disabled={withDrafts}
          onClick={() => {
            pb.pause()
            setExporting(true)
          }}
        >
          {t('export.button')}
        </Button>
      </span>
    </Tooltip>
  )

  const chooseAthlete = pb.view === 'athlete' && !pb.athleteId && (
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{ textAlign: compact ? 'center' : 'left' }}
    >
      {t('playback.chooseAthlete')}
    </Typography>
  )

  const row = { display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' } as const
  const centred = { ...row, justifyContent: 'center' } as const
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: compact ? 1 : 0.5 }}>
      {transport}
      {compact ? (
        <>
          {counter}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>{viewToggle}</Box>
            <HelpLink topic="views" />
          </Box>
          {athletePicker}
          {rotation}
          {chooseAthlete}
          <Box sx={centred}>
            {scopeToggle}
            {speedSelect}
          </Box>
          <Box sx={{ ...centred, columnGap: 2, rowGap: 0 }}>{switches}</Box>
          {exportButton && <Box sx={centred}>{exportButton}</Box>}
        </>
      ) : (
        <>
          <Box sx={row}>
            {counter}
            <Box sx={{ flex: 1 }} />
            {scopeToggle}
            {speedSelect}
            {switches}
          </Box>
          <Box sx={row}>
            {viewToggle}
            <HelpLink topic="views" />
            {athletePicker}
            {rotation}
            <Box sx={{ flex: 1 }} />
            {exportButton}
            {chooseAthlete}
          </Box>
        </>
      )}
      {exporting && doc && (
        <ExportDialog
          doc={doc}
          piece={piece}
          pieceIndex={pieceIndex}
          choreography={choreography}
          highlightId={highlightId}
          onClose={() => setExporting(false)}
        />
      )}
    </Box>
  )
}
