// Íconos propios (SVG en texto) para categorías, estados y localidades.
// Se usan en los filtros, en las tarjetas y dentro de los marcadores del mapa.
// Cada parte animable tiene una clase (a-*) que index.css anima.

const ICON_PATHS = {
  // ---- Categorías ----
  vias: '<g class="a-wobble"><path d="M12 3 7.5 19h9L12 3Z"/><path d="M9.2 13h5.6M10.4 8.5h3.2"/><path d="M5 20.5h14"/></g>',
  alumbrado:
    '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6V16h5.4v-.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3Z"/><g class="a-blink"><path d="M3 9H1.5M22.5 9H21M5 3.5 4 2.5M19 3.5l1-1"/></g>',
  residuos:
    '<g class="a-lid"><path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/></g><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
  drenaje:
    '<path d="M3 15c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0"/><path d="M3 19.5c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0"/><g class="a-drop"><path d="M12 2.5s-3 3.4-3 5.5a3 3 0 0 0 6 0c0-2.1-3-5.5-3-5.5Z"/></g>',
  movilidad:
    '<rect x="8" y="2.5" width="8" height="19" rx="3"/><circle class="a-light1" cx="12" cy="7" r="1.6"/><circle class="a-light2" cx="12" cy="12" r="1.6"/><circle class="a-light3" cx="12" cy="17" r="1.6"/>',
  'espacio-publico':
    '<path d="M12 21v-6"/><g class="a-sway"><path d="M12 15c-4 0-6-2.3-6-5a4 4 0 0 1 2.2-3.6A4 4 0 0 1 12 3a4 4 0 0 1 3.8 3.4A4 4 0 0 1 18 10c0 2.7-2 5-6 5Z"/></g><path d="M7 21h10"/>',
  seguridad: '<g class="a-pulse"><path d="M12 2.8 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.7 4.3-1.4 7.5-5.1 7.5-9.7V6L12 2.8Z"/><path d="m9 12 2 2 4-4"/></g>',
  clima:
    '<path d="M7 16.5a4.5 4.5 0 1 1 .9-8.9A5.5 5.5 0 0 1 18.5 9 3.8 3.8 0 0 1 18 16.5H7Z"/><g class="a-flash"><path d="M12.5 13 10 18h3l-1.5 4"/></g>',
  arroyo:
    '<g class="a-wave"><path d="M2 8c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 .8"/><path d="M2 13c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 .8"/><path d="M2 18c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 .8"/></g>',
  incendio:
    '<g class="a-flame"><path d="M12 21.5c-3.9 0-6.5-2.6-6.5-6 0-4.3 4.2-6.2 4.8-11 2.6 1.8 4.4 4.3 4.6 7 .9-.9 1.4-2.1 1.5-3.2 1.6 1.7 2.1 4 2.1 5.5 0 4.3-2.6 7.7-6.5 7.7Z"/><path d="M12 21.5c-1.7 0-2.8-1.2-2.8-2.8 0-2 2.8-3.6 2.8-3.6s2.8 1.6 2.8 3.6c0 1.6-1.1 2.8-2.8 2.8Z"/></g>',

  // ---- Estados (mismo estilo: trazo 2, esquinas redondeadas) ----
  // Recibido: bandeja de entrada con una flecha que entra
  recibido:
    '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1Z"/><g class="a-drop"><path d="M12 2v7M9.5 6.5 12 9l2.5-2.5"/></g>',
  // En revisión: documento con lupa
  en_revision:
    '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M14 3v5h5"/><path d="M19 8v2"/><g class="a-scan"><circle cx="16" cy="16" r="3"/><path d="m18.2 18.2 2.8 2.8"/></g>',
  // Asignado: persona con visto bueno (ya tiene responsable)
  asignado:
    '<circle cx="9" cy="7" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 3.5 1.1"/><g class="a-pop"><path d="m15.5 18 2 2 4-4"/></g>',
  // En atención: llave de herramientas (se está trabajando)
  en_atencion:
    '<g class="a-spin"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8Z"/></g>',
  // Resuelto: círculo con visto bueno
  resuelto: '<g class="a-pop"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/></g>',
  // Rechazado: círculo con X
  rechazado: '<g class="a-shake"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></g>',

  // ---- Genéricos ----
  pin: '<g class="a-bounce"><path d="M12 21.5s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10.5" r="2.3"/></g>',
  all: '<g class="a-pop"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></g>',
}

/** Devuelve el SVG del ícono como texto. */
export function iconSvg(name, size = 22) {
  const body = ICON_PATHS[name] || ICON_PATHS.pin
  return `<svg class="ico ico-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`
}

// Color de cada categoría (paleta de la plataforma + 3 tonos extra para que no se repitan)
export const CATEGORY_COLORS = {
  vias: '#FF9A00',
  alumbrado: '#FFD60A',
  residuos: '#1B9E3A',
  drenaje: '#0B4FC4',
  movilidad: '#7C3AED',
  'espacio-publico': '#2FD84A',
  seguridad: '#0B1B33',
  clima: '#38BDF8',
  arroyo: '#1E3A8A',
  incendio: '#D81E2B',
}

// Colores claros que necesitan ícono/texto oscuro encima
const LIGHT = new Set(['#FFD60A', '#2FD84A', '#38BDF8', '#FF9A00'])

export function categoryColor(slug) {
  return CATEGORY_COLORS[slug] || '#0B4FC4'
}

export function inkOn(color) {
  return LIGHT.has(color) ? '#0B1B33' : '#FFFFFF'
}

// Colores de borde de cada localidad (tomados del mapa de referencia, más saturados para verse sobre el mapa)
export const LOCALITY_COLORS = {
  Riomar: '#E0567A',
  'Norte-Centro Histórico': '#F28C28',
  Suroccidente: '#D4B000',
  Metropolitana: '#2E9E44',
  Suroriente: '#C2185B',
}
