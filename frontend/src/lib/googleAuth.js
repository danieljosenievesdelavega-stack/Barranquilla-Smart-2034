import { GOOGLE_CLIENT_ID } from './config'

const KEY = 'bs-google'

function randomId() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Lleva a la persona a la página de Google para ELEGIR su cuenta (prompt=select_account).
 * Google la devuelve a /ingresar con un "ID token" en la URL; LoginPage lo valida con el backend.
 * Funciona sin ventanas emergentes, en celular, tablet y computador.
 */
export function startGoogleLogin(from) {
  const nonce = randomId()
  const state = randomId()
  sessionStorage.setItem(KEY, JSON.stringify({ nonce, state, from }))
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${window.location.origin}/ingresar`,
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: 'select_account',
    nonce,
    state,
  })
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
}

/** Lee la respuesta de Google en la URL (#id_token=...). Devuelve null si no viene de Google. */
let cached

export function readGoogleResponse() {
  if (cached !== undefined) return cached
  cached = parse()
  return cached
}

function parse() {
  if (!window.location.hash.includes('id_token=') && !window.location.hash.includes('error=')) return null
  const params = new URLSearchParams(window.location.hash.slice(1))
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  let saved = null
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) || 'null')
  } catch {
    saved = null
  }
  sessionStorage.removeItem(KEY)
  if (params.get('error') || !saved || params.get('state') !== saved.state) return { error: true }
  return { idToken: params.get('id_token'), nonce: saved.nonce, from: saved.from }
}

