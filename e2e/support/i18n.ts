import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export type Lang = 'it' | 'en'
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src', 'i18n')
const catalogs: Record<Lang, unknown> = {
  it: JSON.parse(readFileSync(join(dir, 'it.json'), 'utf8')),
  en: JSON.parse(readFileSync(join(dir, 'en.json'), 'utf8')),
}

/** The app's own texts, so that the same steps work in both languages. */
export function translator(lang: Lang) {
  return (key: string, values: Record<string, string | number> = {}): string => {
    let value: unknown = catalogs[lang]
    for (const part of key.split('.')) value = (value as Record<string, unknown>)?.[part]
    if (typeof value !== 'string') throw new Error(`missing text ${lang}:${key}`)
    return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name] ?? ''))
  }
}
