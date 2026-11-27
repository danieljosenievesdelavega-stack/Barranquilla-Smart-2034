import { createContext, useContext } from 'react'
import es from './locales/es'

// Los 10 idiomas más hablados del mundo (Ethnologue 2025, hablantes totales) + japonés.
export const LANGUAGES = [
  { code: 'es', name: 'Español', english: 'Spanish', locale: 'es-CO' },
  { code: 'en', name: 'English', english: 'English', locale: 'en-US' },
  { code: 'zh', name: '中文', english: 'Chinese (Mandarin)', locale: 'zh-CN' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', locale: 'hi-IN' },
  { code: 'fr', name: 'Français', english: 'French', locale: 'fr-FR' },
  { code: 'ar', name: 'العربية', english: 'Arabic', locale: 'ar', dir: 'rtl' },
  { code: 'bn', name: 'বাংলা', english: 'Bengali', locale: 'bn-BD' },
  { code: 'pt', name: 'Português', english: 'Portuguese', locale: 'pt-BR' },
  { code: 'ru', name: 'Русский', english: 'Russian', locale: 'ru-RU' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian', locale: 'id-ID' },
  { code: 'ja', name: '日本語', english: 'Japanese', locale: 'ja-JP' },
]

export const STORAGE_KEY = 'bs-lang'

// Carga diferida: cada idioma se descarga solo cuando se elige
const loaders = import.meta.glob(['./locales/*.js', '!./locales/es.js'])

export async function loadDictionary(code) {
  if (code === 'es') return es
  const loader = loaders[`./locales/${code}.js`]
  if (!loader) return es
  const mod = await loader()
  return mod.default
}

// Estado del idioma también fuera de React (mensajes de error de la API, fechas)
const current = { code: 'es', dict: es }

export function setCurrent(code, dict) {
  current.code = code
  current.dict = dict
}

export function currentLocale() {
  return LANGUAGES.find((l) => l.code === current.code)?.locale || 'es-CO'
}

/** Traduce una clave. Si falta en el idioma elegido, usa el español. */
export function tr(key, vars) {
  const text = current.dict[key] ?? es[key] ?? key
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`))
}

// Nombre en español → slug (las gráficas reciben nombres desde el backend)
export const CATEGORY_SLUG_BY_NAME = Object.fromEntries(
  Object.entries(es)
    .filter(([k]) => k.startsWith('cat.'))
    .map(([k, v]) => [v, k.slice(4)]),
)

/** Nombre de la categoría en el idioma actual (si no hay traducción, el que manda el backend). */
export function categoryName(category) {
  const key = `cat.${category?.slug}`
  const text = tr(key)
  return text === key ? category?.name || '' : text
}

export const I18nContext = createContext({ lang: 'es', t: tr, setLang: () => {}, openPicker: () => {} })

export function useI18n() {
  return useContext(I18nContext)
}
