import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'

// Números verificados: directorio de emergencias de la Alcaldía de Barranquilla y Policía Nacional.
const PRIORITY = [
  { n: '123', key: 'sos.123', icon: 'siren' },
  { n: '112', key: 'sos.112', icon: 'phone' },
  { n: '165', key: 'sos.165', icon: 'shield' },
  { n: '119', key: 'sos.119', icon: 'fire' },
  { n: '132', key: 'sos.132', icon: 'cross' },
  { n: '144', key: 'sos.144', icon: 'helmet' },
]
const OTHERS = [
  { n: '#767', key: 'sos.767', icon: 'car' },
  { n: '155', key: 'sos.155', icon: 'heart' },
  { n: '164', key: 'sos.164', icon: 'flame' },
  { n: '115', key: 'sos.115', icon: 'bolt' },
]

const ICONS = {
  siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14v-3H5z"/><path d="M12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  shield: '<path d="M12 2.8 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.7 4.3-1.4 7.5-5.1 7.5-9.7V6z"/>',
  fire: '<path d="M12 21.5c-3.9 0-6.5-2.6-6.5-6 0-4.3 4.2-6.2 4.8-11 2.6 1.8 4.4 4.3 4.6 7 .9-.9 1.4-2.1 1.5-3.2 1.6 1.7 2.1 4 2.1 5.5 0 4.3-2.6 7.7-6.5 7.7z"/>',
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  helmet: '<path d="M3 17h18"/><path d="M5 17a7 7 0 0 1 14 0"/><path d="M12 10V6"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  flame: '<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 1-5.5 1-7.5z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
}

function Svg({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  )
}

/** Botón lateral SOS (fondo rojo, letras blancas) que abre un panel con los números de emergencia. */
export function SosButton() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function close() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const row = (item) => (
    <li key={item.n}>
      <a className="sos-row" href={`tel:${encodeURIComponent(item.n)}`} aria-label={`${t('sos.call', { n: item.n })}: ${t(item.key)}`}>
        <span className="sos-ico">
          <Svg name={item.icon} />
        </span>
        <span className="sos-text">{t(item.key)}</span>
        <span className="sos-number">{item.n}</span>
      </a>
    </li>
  )

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="sos-fab"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('sos.open')}
        onClick={() => setOpen(true)}
      >
        SOS
      </button>
      {open && (
        <div className="sos-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="sos-panel" role="dialog" aria-modal="true" aria-labelledby="sos-title">
            <div className="sos-head">
              <h2 id="sos-title">
                <span className="sos-badge">SOS</span> {t('sos.title')}
              </h2>
              <button ref={closeRef} type="button" className="sos-close" onClick={close} aria-label={t('sos.close')}>
                ×
              </button>
            </div>
            <p className="sos-sub">{t('sos.subtitle')}</p>
            <h3 className="sos-group">{t('sos.priority')}</h3>
            <ul className="sos-list">{PRIORITY.map(row)}</ul>
            <h3 className="sos-group">{t('sos.others')}</h3>
            <ul className="sos-list">{OTHERS.map(row)}</ul>
            <p className="sos-source">{t('sos.source')}</p>
          </div>
        </div>
      )}
    </>
  )
}
