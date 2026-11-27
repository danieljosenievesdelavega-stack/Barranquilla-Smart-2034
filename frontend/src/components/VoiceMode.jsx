import { useCallback, useEffect, useRef, useState } from 'react'
import { currentLocale, useI18n } from '../lib/i18n'

const TAPS = 3 // toques seguidos para activar o desactivar
const WINDOW_MS = 900 // tiempo máximo entre el primer y el último toque
const MAX_MOVE = 40 // los toques deben estar cerca (px), para no confundirlos con desplazarse
const KEY = 'bs-voice'

const READABLE =
  'a, button, [role="option"], [role="radio"], [role="tab"], input, select, textarea, label, summary, h1, h2, h3, h4, p, li, dt, dd, img, .leaflet-marker-icon, .cat-chip, .status-pill'

/** Texto que se lee de un elemento: primero su nombre accesible, luego su contenido. */
function textOf(el) {
  if (!el) return ''
  const label = el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('title')
  if (el.matches('input, select, textarea')) {
    const own = el.closest('label')?.innerText?.split('\n')[0] || label || el.getAttribute('placeholder') || ''
    const value = el.type === 'password' ? '' : el.value
    return [own, value].filter(Boolean).join(': ')
  }
  const text = label || el.innerText || el.textContent || ''
  return text.replace(/\s+/g, ' ').trim().slice(0, 400)
}

function speak(text) {
  if (!('speechSynthesis' in window) || !text) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const locale = currentLocale()
  u.lang = locale
  const base = locale.split('-')[0]
  const voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith(base))
  if (voice) u.voice = voice
  u.rate = 1
  synth.speak(u)
}

/**
 * Modo voz (lector en voz alta, al estilo de TalkBack):
 * - Se activa y desactiva tocando 3 veces seguidas en cualquier parte de la pantalla
 *   (en el computador: 3 clics rápidos, o Alt + Shift + V).
 * - Con el modo activo, lo que se toca o se enfoca con el teclado se lee en voz alta
 *   en el idioma elegido en la página.
 */
export function VoiceMode() {
  const { t } = useI18n()
  const [on, setOn] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) === '1'
    } catch {
      return false
    }
  })
  const onRef = useRef(on)
  const taps = useRef([])
  const lastEl = useRef(null)

  const toggle = useCallback(() => {
    const next = !onRef.current
    onRef.current = next
    setOn(next)
    try {
      sessionStorage.setItem(KEY, next ? '1' : '0')
    } catch {
      // sin almacenamiento: dura solo esta pantalla
    }
    document.body.classList.toggle('voice-on', next)
    // Se habla dentro del mismo toque para que el celular permita el sonido
    speak(next ? t('voice.on') : t('voice.off'))
  }, [t])

  useEffect(() => {
    document.body.classList.toggle('voice-on', onRef.current)
    // Algunos navegadores cargan las voces después
    window.speechSynthesis?.getVoices()
  }, [])

  useEffect(() => {
    function onPointerDown(e) {
      const now = performance.now()
      const list = taps.current.filter((p) => now - p.t < WINDOW_MS)
      list.push({ t: now, x: e.clientX, y: e.clientY })
      taps.current = list
      const first = list[0]
      const near = list.every((p) => Math.abs(p.x - first.x) < MAX_MOVE && Math.abs(p.y - first.y) < MAX_MOVE)
      if (list.length >= TAPS && near) {
        taps.current = []
        toggle()
      }
    }

    function read(target) {
      if (!onRef.current || !(target instanceof Element)) return
      if (target.closest('.voice-badge')) return
      const el = target.closest(READABLE) || target
      const text = textOf(el)
      if (!text) return
      lastEl.current?.classList.remove('voice-focus')
      el.classList.add('voice-focus')
      lastEl.current = el
      speak(text)
    }

    const onClick = (e) => read(e.target)
    const onFocus = (e) => {
      // Solo el foco con teclado (con el mouse ya lo lee el clic)
      if (e.target.matches?.(':focus-visible')) read(e.target)
    }
    const onKey = (e) => {
      if (e.altKey && e.shiftKey && (e.key === 'V' || e.key === 'v')) {
        e.preventDefault()
        toggle()
      }
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('click', onClick, true)
    document.addEventListener('focusin', onFocus, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('focusin', onFocus, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [toggle])

  if (!on) return null
  return (
    <div className="voice-badge" role="status">
      <span aria-hidden="true">🔊</span> {t('voice.badge')}
      <button type="button" onClick={toggle} aria-label={t('voice.stop')}>
        ×
      </button>
    </div>
  )
}
