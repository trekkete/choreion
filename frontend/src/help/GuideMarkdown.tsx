import { Box, Link as MuiLink } from '@mui/material'
import Markdown, { type Components } from 'react-markdown'
import { Link as RouterLink } from 'react-router'
import remarkGfm from 'remark-gfm'
import { isTopic, topicPath } from './topics'

/** Links between topics are written as relative links (`[Viste](views)`). */
const components: Components = {
  a: ({ href = '', children }) => {
    const [target, hash] = href.split('#')
    if (isTopic(target)) {
      return (
        <MuiLink component={RouterLink} to={topicPath(target) + (hash ? `#${hash}` : '')}>
          {children}
        </MuiLink>
      )
    }
    return (
      <MuiLink href={href} target="_blank" rel="noreferrer">
        {children}
      </MuiLink>
    )
  },
}

export function GuideMarkdown({ markdown }: { markdown: string }) {
  return (
    <Box
      sx={{
        lineHeight: 1.65,
        '& h1': { typography: 'h4', mt: 0, mb: 2 },
        '& h2': { typography: 'h6', mt: 4, mb: 1 },
        '& code': { bgcolor: 'action.hover', px: 0.5, borderRadius: 0.5, fontSize: '0.9em' },
        '& blockquote': {
          m: 0,
          my: 2,
          px: 2,
          py: 0.5,
          borderLeft: 4,
          borderColor: 'primary.light',
          bgcolor: 'action.hover',
          borderRadius: 1,
        },
        '& table': { borderCollapse: 'collapse', my: 2, width: '100%', fontSize: '0.92em' },
        '& th, & td': { border: 1, borderColor: 'divider', px: 1, py: 0.5, verticalAlign: 'top' },
        '& th': { bgcolor: 'action.hover' },
        '& li': { mb: 0.5 },
      }}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </Box>
  )
}
