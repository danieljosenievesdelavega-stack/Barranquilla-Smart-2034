import { useCallback, useEffect, useMemo, useState } from 'react'
import { LanguagePanel } from '../components/LanguagePanel'
import { I18nContext, LANGUAGES, STORAGE_KEY, loadDictionary, setCurrent, tr } from '../lib/i18n'

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function I18nProvider({ children }) {
  const saved = readSaved()
  const [lang, setLangState] = useState(saved && LANGUAGES.some((l) => l.code === saved) ? saved : 'es')
  const [version, setVersion] = useState(0) // fuerza a redibujar cuando llega un diccionario
  // La primera visita muestra la pantalla de idioma, como un anuncio
  const [pickerOpen, setPickerOpen] = useState(!saved)

  useEffect(() => {
    let cancelled = false
    loadDictionary(lang).then((dict) => {
      if (cancelled) return
      setCurrent(lang, dict)
      const info = LANGUAGES.find((l) => l.code === lang)
      document.documentElement.lang = lang
      document.documentElement.dir = info?.dir || 'ltr'
      setVersion((v) => v + 1)
    })
    return () => {
      cancelled = true
    }
  }, [lang])

  const setLang = useCallback((code) => {
    setLangState(code)
    try {
      localStorage.setItem(STORAGE_KEY, code)
    } catch {
      // modo privado: el idioma dura solo esta visita
    }
  }, [])

  const value = useMemo(
    // version cambia cuando llega el diccionario, así todos los textos se actualizan
    () => ({ lang, version, t: tr, setLang, openPicker: () => setPickerOpen(true) }),
    [lang, version, setLang],
  )

  return (
    <I18nContext.Provider value={value}>
      {children}
      {pickerOpen && (
        <LanguagePanel
          current={lang}
          onChoose={(code) => {
            setLang(code)
            setPickerOpen(false)
          }}
          onClose={saved ? () => setPickerOpen(false) : null}
        />
      )}
    </I18nContext.Provider>
  )
}
