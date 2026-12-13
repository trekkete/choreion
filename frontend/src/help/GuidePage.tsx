import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import MenuIcon from '@mui/icons-material/Menu'
import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, Navigate, useParams } from 'react-router'
import { GuideMarkdown } from './GuideMarkdown'
import {
  DEFAULT_TOPIC,
  GUIDE_LANGUAGES,
  isTopic,
  TOPIC_GROUPS,
  TOPICS,
  topicMarkdown,
  topicPath,
  topicTitle,
  type TopicId,
} from './topics'

const NAV_WIDTH = 270

interface Props {
  /** Where "back to the app" leads (the app root in the SPA, a configured URL in the standalone site). */
  appUrl?: string | null
}

/** The user guide (#40): navigation by topic, Markdown content, previous/next. */
export function GuidePage({ appUrl = '/' }: Props) {
  const { t, i18n } = useTranslation()
  const { topic: param } = useParams()
  const desktop = useMediaQuery('(min-width: 900px)')
  const [navOpen, setNavOpen] = useState(false)
  const topic: TopicId | null = param === undefined ? DEFAULT_TOPIC : isTopic(param) ? param : null
  const lang = i18n.language

  useEffect(() => {
    if (topic) document.title = `${topicTitle(topic, lang)} · ${t('help.title')} · Choreion`
    window.scrollTo(0, 0)
  }, [topic, lang, t])

  if (!topic) return <Navigate to={topicPath(DEFAULT_TOPIC)} replace />

  const index = TOPICS.indexOf(topic)
  const previous = TOPICS[index - 1]
  const next = TOPICS[index + 1]

  const nav = (
    <List dense sx={{ width: NAV_WIDTH, pt: 0 }} component="nav" aria-label={t('help.contents')}>
      {TOPIC_GROUPS.map((group) => (
        <li key={group.id}>
          <ul style={{ padding: 0 }}>
            <ListSubheader sx={{ lineHeight: '36px' }}>
              {t(`help.groups.${group.id}`)}
            </ListSubheader>
            {group.topics.map((id) => (
              <ListItemButton
                key={id}
                component={RouterLink}
                to={topicPath(id)}
                selected={id === topic}
                onClick={() => setNavOpen(false)}
              >
                <ListItemText primary={topicTitle(id, lang)} />
              </ListItemButton>
            ))}
          </ul>
        </li>
      ))}
    </List>
  )

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky">
        <Toolbar sx={{ gap: 1 }}>
          {!desktop && (
            <IconButton
              color="inherit"
              edge="start"
              aria-label={t('help.contents')}
              onClick={() => setNavOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ flex: 1 }} noWrap>
            {desktop ? `Choreion · ${t('help.title')}` : t('help.title')}
          </Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={GUIDE_LANGUAGES.find((l) => lang.startsWith(l)) ?? 'it'}
            onChange={(_, v: string | null) => v && void i18n.changeLanguage(v)}
            aria-label={t('help.language')}
            sx={{
              bgcolor: 'rgba(255,255,255,0.12)',
              '& .MuiToggleButton-root': { color: 'rgba(255,255,255,0.75)', px: 1, py: 0.25 },
              '& .MuiToggleButton-root.Mui-selected': {
                color: 'primary.main',
                bgcolor: 'common.white',
                fontWeight: 700,
              },
            }}
          >
            {GUIDE_LANGUAGES.map((l) => (
              <ToggleButton key={l} value={l}>
                {l.toUpperCase()}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {appUrl && (
            <Button color="inherit" href={appUrl} sx={{ whiteSpace: 'nowrap' }}>
              {t('help.backToApp')}
            </Button>
          )}
        </Toolbar>
      </AppBar>
      <Box sx={{ display: 'flex' }}>
        {desktop ? (
          <Box
            sx={{
              position: 'sticky',
              top: 64,
              alignSelf: 'flex-start',
              maxHeight: 'calc(100vh - 64px)',
              overflowY: 'auto',
              borderRight: 1,
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            {nav}
          </Box>
        ) : (
          <Drawer open={navOpen} onClose={() => setNavOpen(false)}>
            {nav}
          </Drawer>
        )}
        <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2, md: 5 }, py: 3 }}>
          <Box sx={{ maxWidth: 820 }}>
            <GuideMarkdown markdown={topicMarkdown(topic, lang)} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 5, mb: 2 }}>
              {previous ? (
                <Button
                  component={RouterLink}
                  to={topicPath(previous)}
                  startIcon={<ArrowBackIcon />}
                >
                  {topicTitle(previous, lang)}
                </Button>
              ) : (
                <span />
              )}
              {next && (
                <Button component={RouterLink} to={topicPath(next)} endIcon={<ArrowForwardIcon />}>
                  {topicTitle(next, lang)}
                </Button>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
