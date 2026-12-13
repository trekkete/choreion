import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import it from './it.json'

export const LANGUAGES = ['it', 'en'] as const
const STORAGE_KEY = 'choreion.language'

function storedLanguage(): string {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value && (LANGUAGES as readonly string[]).includes(value) ? value : 'it'
  } catch {
    return 'it'
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    it: { translation: it },
    en: { translation: en },
  },
  lng: storedLanguage(),
  fallbackLng: 'it',
  interpolation: { escapeValue: false },
})

// The chosen language (from the user menu or the guide) is remembered in this browser.
i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    // storage unavailable: the choice lasts until the page is reloaded
  }
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.language

export default i18n
