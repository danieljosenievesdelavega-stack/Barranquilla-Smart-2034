import { formatDate } from '../lib/api'
import { StatusBadge } from './StatusBadge'

/** Historial de estados. En la vista pública no se muestra qué funcionario hizo el cambio. */
export function Timeline({ items }) {
  if (!items?.length) return null
  return (
    <ol className="timeline">
      {items.map((h, i) => (
        <li key={i}>
          <StatusBadge status={h.to_status} />
          <span className="muted small"> {formatDate(h.created_at)}</span>
          {h.note && <p className="timeline-note">{h.note}</p>}
        </li>
      ))}
    </ol>
  )
}
