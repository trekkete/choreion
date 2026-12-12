import type { TFunction } from 'i18next'
import { ApiError } from '../api/client'

/** Human readable, translated message for any error thrown by the API layer. */
export function errorMessage(t: TFunction, error: unknown): string {
  if (error instanceof ApiError) {
    const key = `errors.${error.code}`
    const translated = t(key, { ...error.details, defaultValue: '' })
    if (translated) return translated
    if (error.status >= 500) return t('errors.server')
    return error.message || t('errors.generic')
  }
  if (error instanceof TypeError) return t('errors.network')
  return t('errors.generic')
}
