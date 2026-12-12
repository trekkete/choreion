import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { ProjectSettings } from '../../api/types'

/**
 * Static drawing of the competition field (jury at the bottom): centre axis and 6-metre line are
 * always shown, the parking grid when enabled. The interactive canvas replaces it in phase 3.
 */
export function FieldPreview({ settings }: { settings: ProjectSettings }) {
  const { t } = useTranslation()
  const { fieldWidth: w, fieldDepth: d, gridSize, gridVisible } = settings
  const margin = 1.5
  // SVG y grows downwards: field y (away from the jury) maps to d - y.
  const sixMetreLine = 6
  const gridX: number[] = []
  const gridY: number[] = []
  if (gridVisible && gridSize > 0) {
    for (let x = gridSize; x < w / 2; x += gridSize) gridX.push(x, -x)
    for (let y = gridSize; y < d; y += gridSize) gridY.push(y)
  }
  return (
    <Box sx={{ position: 'relative', width: '100%', maxWidth: 900, mx: 'auto' }}>
      <svg
        viewBox={`${-w / 2 - margin} ${-margin} ${w + 2 * margin} ${d + 2 * margin + 2}`}
        style={{ width: '100%', display: 'block', background: '#fff', borderRadius: 8 }}
        role="img"
        aria-label={t('project.fieldPlaceholder')}
      >
        <rect
          x={-w / 2}
          y={0}
          width={w}
          height={d}
          fill="#F8FAF5"
          stroke="#9CA3AF"
          strokeWidth={0.08}
        />
        {gridX.map((x) => (
          <line key={`gx${x}`} x1={x} y1={0} x2={x} y2={d} stroke="#D1D5DB" strokeWidth={0.04} />
        ))}
        {gridY.map((y) => (
          <line
            key={`gy${y}`}
            x1={-w / 2}
            y1={d - y}
            x2={w / 2}
            y2={d - y}
            stroke="#D1D5DB"
            strokeWidth={0.04}
          />
        ))}
        <line x1={0} y1={0} x2={0} y2={d} stroke="#374151" strokeWidth={0.08} />
        <line
          x1={-w / 2}
          y1={sixMetreLine}
          x2={w / 2}
          y2={sixMetreLine}
          stroke="#DC2626"
          strokeWidth={0.1}
        />
        <rect
          x={-4}
          y={d + 0.6}
          width={8}
          height={1.4}
          fill="none"
          stroke="#DC2626"
          strokeWidth={0.08}
          rx={0.2}
        />
        <text
          x={0}
          y={d + 1.6}
          textAnchor="middle"
          fontSize={0.8}
          fill="#DC2626"
          fontFamily="Roboto, sans-serif"
        >
          GIURIA
        </text>
      </svg>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ position: 'absolute', top: '40%', left: 0, right: 0, textAlign: 'center' }}
      >
        {t('project.fieldPlaceholder')}
      </Typography>
    </Box>
  )
}
