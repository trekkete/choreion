import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChoreographyDoc, PieceDoc, ProjectDocument } from '../api/types'
import { orderedChoreographies } from '../domain/rules'
import { beatToSeconds } from '../domain/tempo'
import { notify } from '../components/notifyStore'
import { saveFile } from '../pages/project/fileSave'
import { choreographyAt, formatTime, scopeRange, slowStepAt, type Scope } from '../playback/clock'
import { usePlayback } from '../playback/playbackStore'
import { availableFormats, encode, FORMAT_INFO, type ExportFormat } from './encoders'
import { createFrameRenderer } from './frameRenderer'
import { planFrames, safeFileName } from './plan'
import { HelpLink } from '../help/HelpLink'

type SizeKey = 'hd' | 'fullhd' | 'small' | 'vertical'
const SIZES: Record<SizeKey, { width: number; height: number }> = {
  hd: { width: 1280, height: 720 },
  fullhd: { width: 1920, height: 1080 },
  small: { width: 640, height: 360 },
  vertical: { width: 720, height: 1280 },
}
const FPS: Record<ExportFormat, number> = { gif: 12, webm: 30, mp4: 30 }

interface Props {
  doc: ProjectDocument
  piece: PieceDoc
  pieceIndex: number
  choreography: ChoreographyDoc | null
  highlightId: string | null
  onClose: () => void
}

/** Exports the playback as video or animated GIF, with the current view and playback options. */
export function ExportDialog({
  doc,
  piece,
  pieceIndex,
  choreography,
  highlightId,
  onClose,
}: Props) {
  const { t } = useTranslation()
  const playback = usePlayback()
  const [formats, setFormats] = useState<ExportFormat[] | null>(null)
  const [format, setFormat] = useState<ExportFormat>('gif')
  const [size, setSize] = useState<SizeKey>('small')
  const [scope, setScope] = useState<Scope>(choreography ? playback.scope : 'piece')
  const [overlay, setOverlay] = useState(true)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    let cancelled = false
    void availableFormats(SIZES.hd.width, SIZES.hd.height).then((list) => {
      if (cancelled) return
      setFormats(list)
      setFormat(list[0])
      setSize(list[0] === 'gif' ? 'small' : 'hd')
    })
    return () => {
      cancelled = true
      abort.current?.abort()
    }
  }, [])

  const choreographies = orderedChoreographies(piece)
  const [start, end] = scopeRange(piece, choreography, scope)
  const seconds = beatToSeconds(piece, end) - beatToSeconds(piece, start)

  const run = async () => {
    const { width, height } = SIZES[size]
    const controller = new AbortController()
    abort.current = controller
    setError(null)
    setProgress(0)
    const render = createFrameRenderer({
      doc,
      piece,
      pieceIndex,
      viewMode: playback.view,
      followId: playback.athleteId,
      freeRotation: playback.freeRotation,
      smooth: playback.smooth,
      showPaths: playback.showPaths,
      highlightId,
      overlay,
      juryLabel: t('field.jury'),
      overlayText: (beat) => {
        const running = choreographyAt(piece, beat)
        return {
          title: `${piece.name} · ${t(`playback.views.${playback.view}`)}`,
          subtitle: `${t('playback.counter', {
            slow: slowStepAt(beat),
            fast: Math.floor(beat),
            time: formatTime(beatToSeconds(piece, beat)),
          })} · ${
            running
              ? t('playback.running', { number: running.number, name: running.choreography.name })
              : t('playback.pauseLabel')
          }`,
        }
      },
    })
    try {
      const blob = await encode({
        format,
        width,
        height,
        fps: FPS[format],
        plan: planFrames(start, end, piece, FPS[format]),
        render,
        onProgress: setProgress,
        signal: controller.signal,
      })
      const number = choreography ? choreographies.indexOf(choreography) + 1 : 0
      const base =
        scope === 'choreography' && choreography
          ? `${piece.name} - ${number} ${choreography.name}`
          : piece.name
      const info = FORMAT_INFO[format]
      await saveFile(blob, `${safeFileName(base)}${info.extension}`, {
        description: t(`export.formats.${format}`),
        accept: { [info.mime]: [info.extension] },
      })
      notify(t('export.done'))
      onClose()
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        setProgress(null)
        return
      }
      console.error(e)
      setError(t('export.failed', { message: e instanceof Error ? e.message : String(e) }))
      setProgress(null)
    }
  }

  const busy = progress !== null
  return (
    <Dialog open onClose={busy ? undefined : onClose}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {t('export.title')}
        <HelpLink topic="export" />
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          {t('export.hint', { view: t(`playback.views.${playback.view}`) })}
        </Typography>
        {error && (
          <Alert severity="error" sx={{ my: 1 }}>
            {error}
          </Alert>
        )}
        <TextField
          select
          label={t('export.scope')}
          value={scope}
          onChange={(e) => setScope(e.target.value as Scope)}
          disabled={busy}
        >
          <MenuItem value="piece">{t('export.scopes.piece', { name: piece.name })}</MenuItem>
          {choreography && (
            <MenuItem value="choreography">
              {t('export.scopes.choreography', {
                number: choreographies.indexOf(choreography) + 1,
                name: choreography.name,
              })}
            </MenuItem>
          )}
        </TextField>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            select
            label={t('export.format')}
            value={formats ? format : ''}
            onChange={(e) => {
              const next = e.target.value as ExportFormat
              setFormat(next)
              if (next === 'gif' && size === 'fullhd') setSize('small')
            }}
            disabled={busy || !formats}
          >
            {(formats ?? []).map((f) => (
              <MenuItem key={f} value={f}>
                {t(`export.formats.${f}`)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label={t('export.size')}
            value={size}
            onChange={(e) => setSize(e.target.value as SizeKey)}
            disabled={busy}
          >
            {(Object.keys(SIZES) as SizeKey[])
              .filter((k) => format !== 'gif' || k !== 'fullhd')
              .map((k) => (
                <MenuItem key={k} value={k}>
                  {t(`export.sizes.${k}`, SIZES[k])}
                </MenuItem>
              ))}
          </TextField>
        </Box>
        <FormControlLabel
          control={
            <Switch
              checked={overlay}
              onChange={(e) => setOverlay(e.target.checked)}
              disabled={busy}
            />
          }
          label={t('export.overlay')}
        />
        <Typography variant="caption" color="text.secondary" component="div">
          {t('export.summary', { seconds: seconds.toFixed(1), fps: FPS[format] })}
          {format === 'gif' && ` ${t('export.gifNote')}`}
        </Typography>
        {busy && (
          <Box sx={{ mt: 2 }}>
            <LinearProgress variant="determinate" value={Math.round((progress ?? 0) * 100)} />
            <Typography variant="caption">
              {t('export.progress', { percent: Math.round((progress ?? 0) * 100) })}
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {busy ? (
          <Button onClick={() => abort.current?.abort()}>{t('common.cancel')}</Button>
        ) : (
          <Button onClick={onClose}>{t('common.close')}</Button>
        )}
        <Button variant="contained" onClick={() => void run()} disabled={busy || !formats}>
          {t('export.start')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
