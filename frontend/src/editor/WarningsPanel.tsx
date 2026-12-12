import { Alert, Box, Collapse, Link, Stack } from '@mui/material'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProjectDocument } from '../api/types'
import { choreographyWarnings } from '../domain/warnings'
import { useProjectUi } from '../pages/project/projectUi'
import { useEditor } from './editorStore'
import { HelpLink } from '../help/HelpLink'

/** Regulation hints for the choreography; clicking one selects the athletes involved. */
export function WarningsPanel({
  doc,
  pieceId,
  choreographyId,
}: {
  doc: ProjectDocument
  pieceId: string
  choreographyId: string
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const warnings = useMemo(
    () => choreographyWarnings(doc, pieceId, choreographyId),
    [doc, pieceId, choreographyId],
  )
  const selectAthlete = useProjectUi((s) => s.selectAthlete)
  const setGroup = useEditor((s) => s.setGroup)
  if (warnings.length === 0) {
    return (
      <Alert
        severity="success"
        variant="outlined"
        sx={{ py: 0, alignItems: 'center' }}
        action={<HelpLink topic="warnings" />}
      >
        {t('editor.warnings.none')}
      </Alert>
    )
  }
  const errors = warnings.filter((w) => w.severity === 'error').length
  return (
    <Box>
      <Alert
        severity={errors > 0 ? 'error' : 'warning'}
        variant="outlined"
        sx={{ py: 0 }}
        action={
          <>
            <Link component="button" variant="body2" onClick={() => setOpen(!open)}>
              {open ? t('editor.warnings.hide') : t('editor.warnings.show')}
            </Link>
            <HelpLink topic="warnings" />
          </>
        }
      >
        {t('editor.warnings.summary', { count: warnings.length })}
      </Alert>
      <Collapse in={open}>
        <Stack spacing={0.5} sx={{ mt: 0.5 }}>
          {warnings.map((w, i) => (
            <Alert
              key={i}
              severity={w.severity}
              sx={{ py: 0, cursor: w.athleteIds.length > 0 ? 'pointer' : 'default' }}
              onClick={() => {
                if (w.athleteIds.length === 0) return
                selectAthlete(w.athleteIds[0])
                setGroup(w.athleteIds.slice(1))
              }}
            >
              {t(`editor.warnings.${w.code}`, w.params)}
            </Alert>
          ))}
        </Stack>
      </Collapse>
    </Box>
  )
}
