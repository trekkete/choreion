import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import AutoGraphIcon from '@mui/icons-material/AutoGraph'
import BrushIcon from '@mui/icons-material/Brush'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import EditIcon from '@mui/icons-material/Edit'
import HistoryIcon from '@mui/icons-material/History'
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import LibraryMusicIcon from '@mui/icons-material/LibraryMusic'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import MovieIcon from '@mui/icons-material/Movie'
import PlayCircleIcon from '@mui/icons-material/PlayCircle'
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch'
import SmartphoneIcon from '@mui/icons-material/Smartphone'
import ThreeSixtyIcon from '@mui/icons-material/ThreeSixty'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import WavingHandIcon from '@mui/icons-material/WavingHand'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  MobileStepper,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/authStore'
import { useGuide } from '../help/useGuide'
import { useOnboarding } from './onboardingStore'
import { slidesFor, type SlideIcon } from './slides'

const ICONS: Record<SlideIcon, React.ElementType> = {
  welcome: WavingHandIcon,
  playback: PlayCircleIcon,
  views: ThreeSixtyIcon,
  phone: SmartphoneIcon,
  video: MovieIcon,
  project: AccountTreeIcon,
  tempo: LibraryMusicIcon,
  edit: EditIcon,
  draw: BrushIcon,
  distribute: AutoGraphIcon,
  warnings: WarningAmberIcon,
  versions: HistoryIcon,
  admin: AdminPanelSettingsIcon,
  ready: RocketLaunchIcon,
}

/**
 * Introduction of the first access (#55): a few cards on what the platform does, different for
 * athletes and for editors/administrators. Opens by itself once (seen = saved on the server, even
 * when skipped) and again from the user menu.
 */
export function OnboardingDialog() {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const markSeen = useAuth((s) => s.markOnboardingSeen)
  const { open, index, show, hide, setIndex } = useOnboarding()
  const guide = useGuide()
  const phone = useMediaQuery('(max-width: 599.95px)')

  // First access: open by itself.
  useEffect(() => {
    if (user && !user.onboardingSeen) show()
  }, [user, show])

  if (!user) return null
  const slides = slidesFor(user.role)
  const slide = slides[Math.min(index, slides.length - 1)]
  const last = index >= slides.length - 1
  const Icon = ICONS[slide.icon]
  const key = `onboarding.slides.${slide.id}`
  const points = t(`${key}.points`, { returnObjects: true, defaultValue: [] }) as string[]

  const close = () => {
    hide()
    void markSeen()
  }
  const go = (delta: number) => setIndex(Math.max(0, Math.min(slides.length - 1, index + delta)))

  return (
    <Dialog
      open={open}
      onClose={close}
      fullScreen={phone}
      maxWidth="sm"
      aria-labelledby="onboarding-title"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
    >
      <Box
        sx={{
          position: 'relative',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.18), rgba(0,0,0,0.12))',
          py: { xs: 4, sm: 5 },
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Typography
          variant="caption"
          sx={{ position: 'absolute', top: 12, left: 16, opacity: 0.85 }}
        >
          {t('onboarding.progress', { current: index + 1, total: slides.length })}
        </Typography>
        {!last && (
          <Button
            onClick={close}
            color="inherit"
            size="small"
            sx={{ position: 'absolute', top: 6, right: 8 }}
          >
            {t('onboarding.skip')}
          </Button>
        )}
        <Box
          sx={{
            width: 96,
            height: 96,
            borderRadius: '50%',
            bgcolor: 'rgba(255,255,255,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon sx={{ fontSize: 56 }} />
        </Box>
      </Box>
      <DialogContent sx={{ minHeight: { sm: 260 } }}>
        <Typography id="onboarding-title" variant="h5" gutterBottom>
          {t(`${key}.title`, { name: user.fullName.split(' ')[0] })}
        </Typography>
        <Typography color="text.secondary">{t(`${key}.text`)}</Typography>
        {points.length > 0 && (
          <List dense sx={{ mt: 1 }}>
            {points.map((point) => (
              <ListItem key={point} disableGutters sx={{ alignItems: 'flex-start' }}>
                <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                  <CheckCircleOutlinedIcon fontSize="small" color="primary" />
                </ListItemIcon>
                <ListItemText primary={point} />
              </ListItem>
            ))}
          </List>
        )}
        {last && guide && (
          <Button
            variant="outlined"
            startIcon={<MenuBookIcon />}
            href={guide('start')}
            target="_blank"
            rel="noopener"
            sx={{ mt: 1 }}
          >
            {t('onboarding.openGuide')}
          </Button>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 1, pb: 1, display: 'block' }}>
        <MobileStepper
          variant="dots"
          steps={slides.length}
          position="static"
          activeStep={index}
          sx={{ bgcolor: 'transparent' }}
          backButton={
            <Button size="small" onClick={() => go(-1)} disabled={index === 0}>
              <KeyboardArrowLeftIcon />
              {t('onboarding.back')}
            </Button>
          }
          nextButton={
            last ? (
              <Button size="small" variant="contained" onClick={close}>
                {t('onboarding.start')}
              </Button>
            ) : (
              <Button size="small" onClick={() => go(1)}>
                {t('onboarding.next')}
                <KeyboardArrowRightIcon />
              </Button>
            )
          }
        />
      </DialogActions>
    </Dialog>
  )
}
