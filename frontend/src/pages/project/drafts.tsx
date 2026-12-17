import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PieceDoc } from '../../api/types'
import { nextPublished, publishedSince } from '../../domain/drafts'
import { create } from 'zustand'

const noticeKey = (projectId: string) => `choreion.inProgressNotice.${projectId}`
const seenKey = (userId: string, projectId: string) => `choreion.lastSeen.${userId}.${projectId}`

function read(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function write(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {
    // Storage unavailable: the notice shows again, nothing else.
  }
}

/**
 * Athletes skip the pieces still in progress (#108): selecting one moves to the first published
 * piece after it, with a notice that can be turned off for the session.
 */
interface Notice {
  skipped: string[]
  target: string | null
}
const useNotice = create<{ notice: Notice | null; set: (n: Notice | null) => void }>((set) => ({
  notice: null,
  set: (notice) => set({ notice }),
}))

export function SkipInProgress({
  projectId,
  pieces,
  pieceId,
  selectPiece,
}: {
  projectId: string
  pieces: PieceDoc[] | undefined
  pieceId: string | null
  selectPiece: (id: string | null) => void
}) {
  const { notice, set: setNotice } = useNotice()
  useEffect(() => {
    if (!pieces || !pieceId) return
    const index = pieces.findIndex((p) => p.id === pieceId)
    if (index < 0 || !pieces[index].inProgress) return
    const target = nextPublished(pieces, index)
    // Every piece in progress between the selected one and where we land.
    const end = target ? pieces.indexOf(target) : pieces.length
    const skipped = pieces
      .slice(Math.min(index, end), Math.max(index + 1, end))
      .filter((p) => p.inProgress)
      .map((p) => p.name)
    selectPiece(target?.id ?? null)
    if (read(sessionStorage, noticeKey(projectId)) !== 'off')
      setNotice({ skipped, target: target?.name ?? null })
  }, [pieces, pieceId, selectPiece, projectId, setNotice])

  return (
    notice && (
      <InProgressDialog
        skipped={notice.skipped}
        target={notice.target}
        onClose={(dontShow) => {
          if (dontShow) write(sessionStorage, noticeKey(projectId), 'off')
          setNotice(null)
        }}
      />
    )
  )
}

function InProgressDialog(props: {
  skipped: string[]
  target: string | null
  onClose: (dontShow: boolean) => void
}) {
  const { t } = useTranslation()
  const [dontShow, setDontShow] = useState(false)
  return (
    <Dialog open onClose={() => props.onClose(dontShow)} maxWidth="xs">
      <DialogTitle>{t('project.drafts.noticeTitle')}</DialogTitle>
      <DialogContent>
        <Typography gutterBottom>
          {t('project.drafts.noticeText', {
            count: props.skipped.length,
            names: props.skipped.join(', '),
          })}
        </Typography>
        <Typography color="text.secondary">
          {props.target
            ? t('project.drafts.noticeJump', { name: props.target })
            : t('project.drafts.noticeNone')}
        </Typography>
        <FormControlLabel
          sx={{ mt: 1 }}
          control={<Checkbox checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} />}
          label={t('project.drafts.noticeDontShow')}
        />
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={() => props.onClose(dontShow)}>
          {t('common.ok')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/**
 * News for athletes (#108): what was published since their last visit to the project on this
 * device. The first visit only remembers the moment.
 */
export function PublishedNotice(props: { userId: string; projectId: string; pieces: PieceDoc[] }) {
  const { t } = useTranslation()
  const key = seenKey(props.userId, props.projectId)
  const [since] = useState(() => read(localStorage, key))
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (since === null) write(localStorage, key, new Date().toISOString())
  }, [since, key])
  if (!since || !open) return null
  const news = publishedSince(props.pieces, since)
  if (news.length === 0) return null
  return (
    <Alert
      severity="success"
      square
      onClose={() => {
        write(localStorage, key, new Date().toISOString())
        setOpen(false)
      }}
    >
      {t('project.drafts.published', { count: news.length, names: news.join(', ') })}
    </Alert>
  )
}
