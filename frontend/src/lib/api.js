import { API_URL } from './config'
import { currentLocale, tr } from './i18n'
import { supabase } from './supabase'

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

async function authHeaders() {
  if (!supabase) return {}
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Llama a la API Flask.
 * - auth: true añade el token de la sesión (solo para rutas que lo necesitan).
 * - body: objeto (se envía como JSON) o FormData (para la foto).
 */
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = auth ? await authHeaders() : {}
  let payload
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError(tr('api.offline'), 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(data?.error || tr('api.unexpected'), res.status, data?.details)
  }
  return data
}

export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' })
}
