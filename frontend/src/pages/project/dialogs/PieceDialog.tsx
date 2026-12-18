import AddIcon from '@mui/icons-material/Add'
import AudioFileIcon from '@mui/icons-material/AudioFile'
import DeleteIcon from '@mui/icons-material/Delete'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { contentApi } from '../../../api/endpoints'
import {
  MERIT_CLASSES,
  SECTIONS,
  type MeritClass,
  type PieceDoc,
  type PieceRequest,
  type PieceSection,
} from '../../../api/types'
import { useApiMutation } from '../../../app/hooks'
import { MidiError, parseMidi, pieceTempoFromMidi, type MidiWarning } from '../../../domain/midi'
import { meritClassOf, pieceDurationSeconds } from '../../../domain/rules'
import { HelpLink } from '../../../help/HelpLink'

interface Props {
  projectId: string
  piece: PieceDoc | null
  onClose: () => void
}

/** Create (piece = null) or edit a piece. Mounted only while open. */
export function PieceDialog({ projectId, piece, onClose }: Props) {
  const { t } = useTranslation()
  const [form, setForm] = useState<PieceRequest>(
    piece
      ? {
          name: piece.name,
          section: piece.section,
          bpm: piece.bpm,
          lengthSteps: piece.lengthSteps,
          tempoChanges: piece.tempoChanges ?? [],
          audioOffsetMs: piece.audioOffsetMs ?? 0,
          meritClassOverride: piece.meritClassOverride,
          flagBearersInvolved: piece.flagBearersInvolved,
        }
      : {
          name: '',
          section: 'BOTH',
          bpm: 120,
          lengthSteps: 16,
          tempoChanges: [],
          audioOffsetMs: 0,
          meritClassOverride: null,
          flagBearersInvolved: false,
        },
  )
  const save = useApiMutation(
    () =>
      piece
        ? contentApi.updatePiece(projectId, piece.id, form)
        : contentApi.createPiece(projectId, form),
    { invalidate: [['document', projectId]], onSuccess: onClose },
  )
  const midiInput = useRef<HTMLInputElement>(null)
  const audioInput = useRef<HTMLInputElement>(null)
  // Audio changes are saved immediately (separate endpoint), the offset with the piece.
  const [audioName, setAudioName] = useState<string | null>(piece?.audio?.fileName ?? null)
  const uploadAudio = useApiMutation(
    (file: File) => contentApi.uploadAudio(projectId, piece!.id, file),
    {
      invalidate: [['document', projectId]],
      success: t('project.audio.uploaded'),
      onSuccess: (info) => setAudioName(info.fileName),
    },
  )
  const removeAudio = useApiMutation(() => contentApi.deleteAudio(projectId, piece!.id), {
    invalidate: [['document', projectId]],
    onSuccess: () => setAudioName(null),
  })
  const [midiResult, setMidiResult] = useState<{ ok: boolean; warnings: MidiWarning[] } | null>(
    null,
  )

  /** Fills BPM, slow steps and tempo changes from a MuseScore MIDI export (D72). */
  const importMidi = async (file: File) => {
    try {
      const tempo = pieceTempoFromMidi(parseMidi(await file.arrayBuffer()))
      setForm((f) => ({
        ...f,
        bpm: tempo.bpm,
        lengthSteps: tempo.lengthSteps,
        tempoChanges: tempo.tempoChanges,
      }))
      setMidiResult({ ok: true, warnings: tempo.warnings })
    } catch (error) {
      if (!(error instanceof MidiError)) console.error(error)
      setMidiResult({ ok: false, warnings: [] })
    }
  }

  // Tempo changes are edited in slow steps (beat 2k − 1 = slow step k).
  const setChange = (index: number, patch: { step?: number; bpm?: number }) =>
    setForm((f) => ({
      ...f,
      tempoChanges: f.tempoChanges.map((c, i) =>
        i !== index
          ? c
          : {
              beat: patch.step !== undefined ? 2 * patch.step - 1 : c.beat,
              bpm: patch.bpm ?? c.bpm,
            },
      ),
    }))
  const addChange = () =>
    setForm((f) => {
      const last = f.tempoChanges.at(-1)
      const step = last ? (last.beat + 1) / 2 + 1 : Math.max(2, Math.floor(f.lengthSteps / 2))
      return {
        ...f,
        tempoChanges: [...f.tempoChanges, { beat: 2 * step - 1, bpm: last?.bpm ?? f.bpm }],
      }
    })
  const removeChange = (index: number) =>
    setForm((f) => ({ ...f, tempoChanges: f.tempoChanges.filter((_, i) => i !== index) }))
  const changesValid = form.tempoChanges.every(
    (c, i, all) =>
      c.beat > 0 && c.bpm >= 20 && c.bpm <= 400 && (i === 0 || c.beat > all[i - 1].beat),
  )

  const duration = pieceDurationSeconds(form)
  const computed = meritClassOf(duration)
  const valid =
    form.name.trim() !== '' &&
    form.bpm >= 20 &&
    form.bpm <= 400 &&
    Number.isInteger(form.lengthSteps) &&
    form.lengthSteps >= 1 &&
    changesValid &&
    Math.abs(form.audioOffsetMs ?? 0) <= 10000

  return (
    <Dialog open onClose={onClose}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {piece ? t('project.editPiece') : t('project.addPiece')}
        <HelpLink topic="pieces" />
      </DialogTitle>
      <DialogContent>
        <TextField
          label={t('common.name')}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
        <TextField
          select
          label={t('project.section')}
          value={form.section}
          onChange={(e) => setForm({ ...form, section: e.target.value as PieceSection })}
        >
          {SECTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              {t(`sections.${s}`)}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label={t('project.bpm')}
            type="number"
            value={form.bpm}
            onChange={(e) => setForm({ ...form, bpm: Number(e.target.value) })}
            slotProps={{ htmlInput: { min: 20, max: 400 } }}
          />
          <TextField
            label={t('project.pieceSteps')}
            type="number"
            value={form.lengthSteps}
            onChange={(e) => setForm({ ...form, lengthSteps: Number(e.target.value) })}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            helperText={t('project.durationComputed', { seconds: duration.toFixed(2) })}
          />
        </Box>
        <TextField
          select
          label={t('project.meritClass')}
          // The automatic class has an empty value: show its label anyway.
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          value={form.meritClassOverride ?? ''}
          onChange={(e) =>
            setForm({ ...form, meritClassOverride: (e.target.value || null) as MeritClass | null })
          }
        >
          <MenuItem value="">
            {computed
              ? t('project.meritClassAuto', { value: computed })
              : t('project.meritClassInvalid')}
          </MenuItem>
          {MERIT_CLASSES.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="subtitle2" sx={{ flex: 1 }}>
            {t('project.tempo.title')}
          </Typography>
          <Button
            size="small"
            startIcon={<UploadFileIcon />}
            onClick={() => midiInput.current?.click()}
          >
            {t('project.tempo.importMidi')}
          </Button>
          <input
            ref={midiInput}
            type="file"
            accept=".mid,.midi,audio/midi"
            hidden
            data-testid="midi-input"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void importMidi(file)
              e.target.value = ''
            }}
          />
        </Box>
        {midiResult && (
          <Alert
            severity={!midiResult.ok ? 'error' : midiResult.warnings.length ? 'warning' : 'success'}
            sx={{ my: 1 }}
          >
            {!midiResult.ok
              ? t('project.tempo.midiInvalid')
              : [
                  t('project.tempo.midiImported', {
                    bpm: form.bpm,
                    steps: form.lengthSteps,
                    count: form.tempoChanges.length,
                  }),
                  ...midiResult.warnings.map((w) => t(`project.tempo.warnings.${w}`)),
                ].join(' ')}
          </Alert>
        )}
        {form.tempoChanges.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            {t('project.tempo.constant', { bpm: form.bpm })}
          </Typography>
        )}
        {form.tempoChanges.map((change, index) => (
          <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TextField
              label={t('project.tempo.fromStep')}
              type="number"
              value={(change.beat + 1) / 2}
              onChange={(e) => setChange(index, { step: Number(e.target.value) })}
              slotProps={{ htmlInput: { min: 1, step: 0.5 } }}
              error={
                change.beat <= 0 || (index > 0 && change.beat <= form.tempoChanges[index - 1].beat)
              }
            />
            <TextField
              label={t('project.bpm')}
              type="number"
              value={change.bpm}
              onChange={(e) => setChange(index, { bpm: Number(e.target.value) })}
              slotProps={{ htmlInput: { min: 20, max: 400 } }}
              error={change.bpm < 20 || change.bpm > 400}
            />
            <Tooltip title={t('common.remove')}>
              <IconButton onClick={() => removeChange(index)} aria-label={t('common.remove')}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        ))}
        <Button size="small" startIcon={<AddIcon />} onClick={addChange}>
          {t('project.tempo.add')}
        </Button>
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          {t('project.audio.title')}
        </Typography>
        {!piece ? (
          <Typography variant="body2" color="text.secondary">
            {t('project.audio.saveFirst')}
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <AudioFileIcon color={audioName ? 'primary' : 'disabled'} />
            <Typography variant="body2" sx={{ flex: 1, minWidth: 120 }} data-testid="audio-name">
              {audioName ?? t('project.audio.none')}
            </Typography>
            <Button
              size="small"
              disabled={uploadAudio.isPending}
              onClick={() => audioInput.current?.click()}
            >
              {audioName ? t('project.audio.replace') : t('project.audio.upload')}
            </Button>
            {audioName && (
              <Button
                size="small"
                color="error"
                disabled={removeAudio.isPending}
                onClick={() => removeAudio.mutate(undefined)}
              >
                {t('common.remove')}
              </Button>
            )}
            <input
              ref={audioInput}
              type="file"
              accept="audio/*,.mp3,.ogg,.wav,.flac,.m4a"
              hidden
              data-testid="audio-input"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) uploadAudio.mutate(file)
                e.target.value = ''
              }}
            />
          </Box>
        )}
        {piece && audioName && (
          <TextField
            label={t('project.audio.offset')}
            type="number"
            value={form.audioOffsetMs ?? 0}
            onChange={(e) => setForm({ ...form, audioOffsetMs: Number(e.target.value) })}
            helperText={t('project.audio.offsetHint')}
            slotProps={{ htmlInput: { min: -10000, max: 10000, step: 10 } }}
          />
        )}
        <FormControlLabel
          control={
            <Switch
              checked={form.flagBearersInvolved}
              onChange={(e) => setForm({ ...form, flagBearersInvolved: e.target.checked })}
            />
          }
          label={t('project.flagBearersInvolved')}
        />
        {!piece && (
          <FormControlLabel
            control={
              <Switch
                checked={!!form.draft}
                onChange={(e) => setForm({ ...form, draft: e.target.checked })}
              />
            }
            label={t('project.drafts.createAsDraft')}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          disabled={!valid || save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
