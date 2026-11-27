import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ErrorMessage, SuccessMessage } from '../components/Feedback'
import { useAuth } from '../context/authContext'
import { GoogleButton } from '../components/GoogleButton'
import { readGoogleResponse } from '../lib/googleAuth'
import { GOOGLE_CLIENT_ID } from '../lib/config'
import { useI18n } from '../lib/i18n'

export function LoginPage() {
  const { session, signIn, signUp, signInWithGoogleCredential, configured } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/reportar'

  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '', accept: false })
  // Respuesta de Google en la URL (si la persona viene de elegir su cuenta)
  const [google] = useState(readGoogleResponse)
  const [error, setError] = useState(() => (google?.error ? t('login.googleFail') : null))
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(Boolean(google?.idToken))

  // Al volver de Google: se valida el token con el backend y se abre la sesión (una sola vez)
  const handled = useRef(false)
  useEffect(() => {
    if (handled.current || !google?.idToken) return
    handled.current = true
    signInWithGoogleCredential(google.idToken, google.nonce)
      .catch((err) => setError(err?.message ? err : t('login.googleFail')))
      .finally(() => setBusy(false))
  }, [google, signInWithGoogleCredential, t])

  if (session) return <Navigate to={google?.from || from} replace />

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setInfo('')
    if (mode === 'signup') {
      if (form.fullName.trim().length < 3) return setError(t('login.err.name'))
      if (form.password.length < 8) return setError(t('login.err.password'))
      if (!form.accept) return setError(t('login.err.accept'))
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn(form.email.trim(), form.password)
        navigate(from, { replace: true })
      } else {
        const { needsConfirmation } = await signUp(form.email.trim(), form.password, form.fullName.trim())
        if (needsConfirmation) {
          setInfo(t('login.created'))
          setMode('login')
        } else {
          navigate(from, { replace: true })
        }
      }
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  if (!configured) {
    return <ErrorMessage error={t('login.notConfigured')} />
  }

  return (
    <section className="narrow">
      <h1>{mode === 'login' ? t('login.title') : t('signup.title')}</h1>
      <p className="muted">{t('login.intro')}</p>
      <div className="tabs" role="tablist" aria-label={t('login.tabs')}>
        <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>
          {t('login.title')}
        </button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')}>
          {t('signup.title')}
        </button>
      </div>
      <SuccessMessage>{info}</SuccessMessage>
      <ErrorMessage error={error} />
      <form className="form" onSubmit={handleSubmit} noValidate>
        {mode === 'signup' && (
          <label>
            {t('login.name')}
            <input type="text" autoComplete="name" value={form.fullName} onChange={set('fullName')} required maxLength={120} />
          </label>
        )}
        <label>
          {t('login.email')}
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>
          {t('login.password')}
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={form.password}
            onChange={set('password')}
            required
            minLength={8}
          />
        </label>
        {mode === 'signup' && (
          <label className="checkbox">
            <input type="checkbox" checked={form.accept} onChange={set('accept')} />
            <span>
              {t('login.accept')} <Link to="/privacidad">{t('login.acceptLink')}</Link>
            </span>
          </label>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? t('login.wait') : mode === 'login' ? t('login.title') : t('signup.title')}
        </button>
      </form>
      <div className="social-login">
        <p className="divider">
          <span>{t('login.or')}</span>
        </p>
        <div className="social-buttons">
          {GOOGLE_CLIENT_ID ? (
            <GoogleButton from={from} disabled={busy} />
          ) : (
            <p className="alert alert-info">{t('login.googleNotReady')}</p>
          )}
        </div>
      </div>
    </section>
  )
}
