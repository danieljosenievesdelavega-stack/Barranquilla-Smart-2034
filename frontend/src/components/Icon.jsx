import { iconSvg } from '../lib/icons'

/** Ícono animado (las animaciones se activan al pasar el cursor sobre el elemento padre con clase .anim-host). */
export function Icon({ name, size = 22, className = '' }) {
  return <span className={`ico-wrap ${className}`} dangerouslySetInnerHTML={{ __html: iconSvg(name, size) }} />
}
