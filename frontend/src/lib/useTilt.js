import { useEffect } from 'react'

/**
 * Paneles que se inclinan suavemente siguiendo el cursor (elementos con la clase .tilt).
 * Solo en computadores con mouse y si la persona no pidió "reducir movimiento".
 */
export function useTilt(maxDeg = 5) {
  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduce) return undefined

    let current = null
    const reset = (el) => {
      el.style.removeProperty('--rx')
      el.style.removeProperty('--ry')
      el.classList.remove('is-tilting')
    }
    const onMove = (e) => {
      const el = e.target instanceof Element ? e.target.closest('.tilt') : null
      if (current && current !== el) reset(current)
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      el.classList.add('is-tilting')
      el.style.setProperty('--rx', `${(-y * maxDeg).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(x * maxDeg).toFixed(2)}deg`)
      el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
    }
    const onLeave = () => {
      if (current) reset(current)
      current = null
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [maxDeg])
}
