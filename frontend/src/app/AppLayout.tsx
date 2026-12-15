import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import FolderIcon from '@mui/icons-material/Folder'
import FolderSharedIcon from '@mui/icons-material/FolderShared'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import LogoutIcon from '@mui/icons-material/Logout'
import MailIcon from '@mui/icons-material/Mail'
import MenuIcon from '@mui/icons-material/Menu'
import PeopleIcon from '@mui/icons-material/People'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import PersonIcon from '@mui/icons-material/Person'
import SlideshowIcon from '@mui/icons-material/Slideshow'
import TranslateIcon from '@mui/icons-material/Translate'
import TuneIcon from '@mui/icons-material/Tune'
import {
  AppBar,
  Box,
  ButtonBase,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { isAdmin, useAuth } from '../auth/authStore'
import { Logo } from '../components/Logo'
import { VersionInfo } from '../components/VersionInfo'
import { useGuide } from '../help/useGuide'
import { OnboardingDialog } from '../onboarding/OnboardingDialog'
import { useOnboarding } from '../onboarding/onboardingStore'

export function AppLayout() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [userMenu, setUserMenu] = useState<HTMLElement | null>(null)
  const guide = useGuide()
  const showOnboarding = useOnboarding((s) => s.show)

  const go = (path: string) => {
    setDrawerOpen(false)
    navigate(path)
  }

  const navItem = (path: string, label: string, icon: React.ReactNode) => (
    <ListItemButton selected={location.pathname === path} onClick={() => go(path)}>
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText primary={label} />
    </ListItemButton>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static">
        <Toolbar variant="dense">
          <IconButton
            edge="start"
            color="inherit"
            aria-label={t('nav.menu')}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1, ml: 1, display: 'flex', alignItems: 'center' }}>
            <ButtonBase
              onClick={() => navigate('/')}
              aria-label={t('nav.projects')}
              sx={{ borderRadius: 1, p: 0.5 }}
            >
              <Logo height={24} variant="bar" />
            </ButtonBase>
          </Box>
          <Tooltip title={user?.fullName ?? ''}>
            <IconButton
              color="inherit"
              onClick={(e) => setUserMenu(e.currentTarget)}
              aria-label={t('auth.profile')}
            >
              <AccountCircleIcon />
            </IconButton>
          </Tooltip>
          <Menu anchorEl={userMenu} open={userMenu !== null} onClose={() => setUserMenu(null)}>
            <MenuItem disabled>
              <Box>
                <Typography variant="body2">{user?.fullName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.email} · {user && t(`roles.${user.role}`)}
                </Typography>
              </Box>
            </MenuItem>
            <Divider />
            <MenuItem
              onClick={() => {
                setUserMenu(null)
                navigate('/profile')
              }}
            >
              <ListItemIcon>
                <PersonIcon fontSize="small" />
              </ListItemIcon>
              {t('auth.profile')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setUserMenu(null)
                showOnboarding()
              }}
            >
              <ListItemIcon>
                <SlideshowIcon fontSize="small" />
              </ListItemIcon>
              {t('onboarding.menu')}
            </MenuItem>
            <MenuItem
              aria-label={`${t('language.label')}: ${t('language.switch')}`}
              onClick={() => {
                setUserMenu(null)
                void i18n.changeLanguage(i18n.language === 'en' ? 'it' : 'en')
              }}
            >
              <ListItemIcon>
                <TranslateIcon fontSize="small" />
              </ListItemIcon>
              {t('language.switch')}
            </MenuItem>
            <MenuItem
              onClick={async () => {
                setUserMenu(null)
                await logout()
                navigate('/login')
              }}
            >
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              {t('auth.logout')}
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 260, display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Toolbar variant="dense">
            <Logo height={22} variant="menu" />
          </Toolbar>
          <Divider />
          <List>
            {navItem('/', t('nav.projects'), <FolderIcon />)}
            {guide && (
              <ListItemButton
                component="a"
                href={guide()}
                target="_blank"
                rel="noopener"
                onClick={() => setDrawerOpen(false)}
              >
                <ListItemIcon>
                  <MenuBookIcon />
                </ListItemIcon>
                <ListItemText primary={t('nav.guide')} />
                <OpenInNewIcon fontSize="small" color="action" />
              </ListItemButton>
            )}
          </List>
          {isAdmin(user) && (
            <List subheader={<ListSubheader>{t('nav.administration')}</ListSubheader>}>
              {navItem('/admin/users', t('nav.users'), <PeopleIcon />)}
              {navItem('/admin/projects', t('nav.allProjects'), <FolderSharedIcon />)}
              {navItem('/admin/licenses', t('nav.licenses'), <WorkspacePremiumIcon />)}
              {navItem('/admin/smtp', t('nav.smtp'), <MailIcon />)}
              {navItem('/admin/settings', t('nav.settings'), <TuneIcon />)}
            </List>
          )}
          <Box sx={{ flex: 1 }} />
          <Divider />
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AdminPanelSettingsIcon fontSize="small" color="disabled" />
            <VersionInfo />
          </Box>
        </Box>
      </Drawer>
      <Box
        component="main"
        sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'auto' }}
      >
        <Outlet />
        <OnboardingDialog />
      </Box>
    </Box>
  )
}
