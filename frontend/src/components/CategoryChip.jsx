import { categoryColor, inkOn } from '../lib/icons'
import { categoryName, useI18n } from '../lib/i18n'
import { Icon } from './Icon'

/** Etiqueta del tipo de reporte: ícono + nombre, con el color de su categoría. */
export function CategoryChip({ category, size = 'md' }) {
  useI18n()
  const color = categoryColor(category?.slug)
  return (
    <span className={`cat-chip cat-chip-${size} anim-host`} style={{ '--c': color, '--ink': inkOn(color) }}>
      <Icon name={category?.slug} size={size === 'sm' ? 16 : 18} />
      <span>{categoryName(category)}</span>
    </span>
  )
}
