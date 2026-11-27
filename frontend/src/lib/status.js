// Cada estado tiene color, ícono Y nombre: el color nunca es la única señal (accesibilidad).
// Todos los colores tienen contraste suficiente con texto blanco y sobre fondo crema.
export const STATUS = {
  recibido: { label: 'Recibido', color: '#5B6472' },
  en_revision: { label: 'En revisión', color: '#B45309' },
  asignado: { label: 'Asignado', color: '#0B4FC4' },
  en_atencion: { label: 'En atención', color: '#6D28D9' },
  resuelto: { label: 'Resuelto', color: '#15803D' },
  rechazado: { label: 'Rechazado', color: '#C8102E' },
}

export const STATUS_ORDER = ['recibido', 'en_revision', 'asignado', 'en_atencion', 'resuelto', 'rechazado']

export function statusColor(status) {
  return STATUS[status]?.color || '#5B6472'
}
