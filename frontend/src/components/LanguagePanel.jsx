import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, loadDictionary } from '../lib/i18n'
import es from '../lib/locales/es'

/**
 * Pantalla de idioma tipo anuncio: aparece en la primera visita y desde el botón Idioma.
 * El título principal va en inglés ("Select your language") para que lo entienda cualquier visitante;
 * debajo se muestra el mismo mensaje en el idioma que se va eligiendo.
 */
export function LanguagePanel({ current, onChoose, onClose }) {
  const [choice, setChoice] = useState(current)
  const [preview, setPreview] = useState(es)
  const listRef = useRef(null)
  const continueRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    loadDictionary(choice).then((d) => !cancelled && setPreview(d))
    return () => {
      cancelled = true
    }
  }, [choice])

  // Foco inicial en el idioma marcado, Escape cierra (si ya había un idioma) y el foco no sale del panel
  useEffect(() => {
    listRef.current?.querySelector('[aria-checked="true"]')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  function onRadioKey(e) {
    const i = LANGUAGES.findIndex((l) => l.code === choice)
    const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!next) return
    e.preventDefault()
    const n = (i + next + LANGUAGES.length) % LANGUAGES.length
    setChoice(LANGUAGES[n].code)
    listRef.current?.querySelectorAll('[role="radio"]')[n]?.focus()
  }

  const info = LANGUAGES.find((l) => l.code === choice)

  return (
    <div className="lang-overlay" role="presentation">
      <div className="lang-card" role="dialog" aria-modal="true" aria-labelledby="lang-title" aria-describedby="lang-sub">
        {onClose && (
          <button type="button" className="lang-x" onClick={onClose} aria-label={preview['nav.close'] || 'Close'}>
            ×
          </button>
        )}
        <img className="lang-logo" src="/logo-caiman.png" alt="" width="72" height="72" />
        <p className="lang-kicker">Barranquilla Smart 2034</p>
        <h2 id="lang-title" className="lang-title">
          Select your language
        </h2>
        <p id="lang-sub" className="lang-sub" lang={choice} dir={info?.dir || 'ltr'}>
          {preview['lang.title']}
        </p>
        <div ref={listRef} className="lang-bar" role="radiogroup" aria-labelledby="lang-title" onKeyDown={onRadioKey}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={l.code === choice}
              tabIndex={l.code === choice ? 0 : -1}
              className="lang-chip"
              lang={l.code}
              onClick={() => setChoice(l.code)}
              onDoubleClick={() => onChoose(l.code)}
            >
              <span className="lang-native">{l.name}</span>
              <span className="lang-english">{l.english}</span>
            </button>
          ))}
        </div>
        <p className="lang-note" lang={choice} dir={info?.dir || 'ltr'}>
          {preview['lang.note']}
        </p>
        <button ref={continueRef} type="button" className="btn btn-primary lang-continue" onClick={() => onChoose(choice)}>
          <span lang={choice}>{preview['lang.continue']}</span>
          {choice !== 'en' && <span className="lang-continue-en"> · Continue</span>}
        </button>
      </div>
    </div>
  )
}
