import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../context/authContext'
import { LANGUAGES, useI18n } from '../lib/i18n'
import { useTilt } from '../lib/useTilt'
import { SosButton } from './SosButton'
import { VoiceMode } from './VoiceMode'

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  )
}

export function Layout() {
  const { session, profile, isStaff, signOut } = useAuth()
  const { t, lang, openPicker } = useI18n()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const close = () => setOpen(false)
  useTilt()

  async function handleSignOut() {
    await signOut()
    close()
    navigate('/')
  }

  const langInfo = LANGUAGES.find((l) => l.code === lang)

  return (
    <>
      <a href="#contenido" className="skip-link">
        {t('app.skip')}
      </a>
      <header className="site-header glass">
        <div className="container header-inner">
          <Link to="/" className="brand" onClick={close} aria-label={t('nav.home')}>
            <img className="brand-logo" src="/logo-caiman.png" alt="" width="44" height="44" />
            <span className="brand-text" translate="no">
              <span className="bw-yellow">Barranquilla</span> <span className="bw-red">Smart</span>{' '}
              <span className="bw-green">2034</span>
            </span>
          </Link>
          <button
            type="button"
            className="lang-btn"
            onClick={() => {
              close()
              openPicker()
            }}
            aria-label={`${t('lang.change')}: ${langInfo?.name}`}
          >
            <GlobeIcon />
            <span className="lang-btn-label">{t('lang.button')}</span>
            <span className="lang-btn-code">{lang.toUpperCase()}</span>
          </button>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="menu-principal"
            aria-label={open ? t('nav.close') : t('nav.menu')}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
          <nav id="menu-principal" className={`main-nav ${open ? 'is-open' : ''}`} aria-label={t('nav.main')}>
            <NavLink to="/" end onClick={close}>
              {t('nav.map')}
            </NavLink>
            <NavLink to="/indicadores" onClick={close}>
              {t('nav.stats')}
            </NavLink>
            <NavLink to="/reportar" onClick={close}>
              {t('nav.report')}
            </NavLink>
            {session && (
              <NavLink to="/mis-reportes" onClick={close}>
                {t('nav.myReports')}
              </NavLink>
            )}
            {isStaff && (
              <NavLink to="/panel" onClick={close}>
                {t('nav.panel')}
              </NavLink>
            )}
            {session ? (
              <button type="button" className="nav-button" onClick={handleSignOut}>
                {t('nav.logout')}
                {profile?.full_name ? ` (${profile.full_name.split(' ')[0]})` : ''}
              </button>
            ) : (
              <NavLink to="/ingresar" onClick={close}>
                {t('nav.login')}
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido" className="container main" tabIndex={-1}>
        <Outlet />
      </main>
      <SosButton />
      <VoiceMode />
      <footer className="site-footer">
        <div className="container">
          <p>{t('footer.text')}</p>
          <p className="voice-hint">🔊 {t('voice.hint')}</p>
          <p>
            <Link to="/privacidad">{t('footer.privacy')}</Link> · {t('footer.maps')} ©{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
