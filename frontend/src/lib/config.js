// Valores públicos que llegan desde frontend/.env (prefijo VITE_).
// Aquí NUNCA va la clave secreta de Supabase ni la contraseña de la base de datos.
// Vacío = misma dirección de la página (en desarrollo Vite reenvía /api a Flask).
// En producción se pone la URL pública del backend, por ejemplo https://mi-api.onrender.com
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
// ID de cliente OAuth de Google Cloud Console (público, no es secreto)
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

// Centro aproximado de Barranquilla y recuadro válido (el mismo que valida el backend)
export const BARRANQUILLA_CENTER = [10.9685, -74.7813]
export const BBOX = { latMin: 10.85, latMax: 11.1, lngMin: -74.95, lngMax: -74.7 }

export function insideBarranquilla(lat, lng) {
  return lat >= BBOX.latMin && lat <= BBOX.latMax && lng >= BBOX.lngMin && lng <= BBOX.lngMax
}
