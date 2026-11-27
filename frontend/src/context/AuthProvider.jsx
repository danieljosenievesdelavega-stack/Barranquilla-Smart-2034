import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { tr } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import { AuthContext } from './authContext'

const STAFF_ROLES = ['staff', 'admin']

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [sessionReady, setSessionReady] = useState(!supabase)
  const [profileFor, setProfileFor] = useState(null) // id del usuario cuyo perfil ya se consultó

  // 1) Sesión de Supabase Auth (se guarda en el navegador y se renueva sola)
  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // 2) Perfil y rol: siempre los decide el backend, nunca el navegador
  const userId = session?.user?.id
  useEffect(() => {
    let cancelled = false
    if (!userId) return undefined
    api('/api/me', { auth: true })
      .then((p) => !cancelled && setProfile(p))
      .catch(() => !cancelled && setProfile(null))
      .finally(() => !cancelled && setProfileFor(userId))
    return () => {
      cancelled = true
    }
  }, [userId])

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(translateAuthError(error.message))
  }, [])

  const signUp = useCallback(async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // Al confirmar el correo, Supabase devuelve a la persona a esta misma página
      options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/ingresar` },
    })
    if (error) throw new Error(translateAuthError(error.message))
    // Si Supabase exige confirmar el correo, no hay sesión todavía
    return { needsConfirmation: !data.session }
  }, [])

  // Inicio con Google (cliente OAuth de Google Cloud Console):
  // el backend valida el token de Google y devuelve un acceso de un solo uso que se canjea por la sesión.
  const signInWithGoogleCredential = useCallback(async (credential, nonce) => {
    const { token_hash: tokenHash } = await api('/api/auth/google', { method: 'POST', body: { credential, nonce } })
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' })
    if (error) throw new Error(tr('login.googleFail'))
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  // El perfil solo vale para el usuario con sesión activa
  const currentProfile = userId && profileFor === userId ? profile : null
  const profileReady = !userId || profileFor === userId

  const value = useMemo(
    () => ({
      configured: Boolean(supabase),
      session,
      profile: currentProfile,
      loading: !sessionReady || !profileReady,
      isStaff: Boolean(currentProfile && STAFF_ROLES.includes(currentProfile.role)),
      signIn,
      signUp,
      signInWithGoogleCredential,
      signOut,
    }),
    [session, currentProfile, sessionReady, profileReady, signIn, signUp, signInWithGoogleCredential, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function translateAuthError(message = '') {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return tr('auth.invalid')
  if (m.includes('email not confirmed')) return tr('auth.notConfirmed')
  if (m.includes('already registered')) return tr('auth.exists')
  if (m.includes('password')) return tr('auth.password')
  if (m.includes('rate limit')) return tr('auth.rate')
  return tr('auth.generic')
}
