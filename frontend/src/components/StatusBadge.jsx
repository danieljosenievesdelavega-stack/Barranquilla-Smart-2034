import { statusColor } from '../lib/status'
import { useI18n } from '../lib/i18n'
import { Icon } from './Icon'

/** Estado del reporte con ícono y nombre (el color nunca es la única señal). */
export function StatusBadge({ status }) {
  const { t } = useI18n()
  return (
    <span className="status-pill anim-host" style={{ '--c': statusColor(status) }}>
      <Icon name={status} size={15} />
      {t(`status.${status}`)}
    </span>
  )
}
