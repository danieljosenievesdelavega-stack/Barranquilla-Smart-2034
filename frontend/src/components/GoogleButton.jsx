import { useState } from 'react'
import { GOOGLE_CLIENT_ID } from '../lib/config'
import { startGoogleLogin } from '../lib/googleAuth'
import { useI18n } from '../lib/i18n'

// Logo oficial que Google publica para sus botones de inicio de sesión
const G_LOGO = 'https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png'
export function GoogleButton({ from, disabled }) {
  const { t } = useI18n()
  const [logoOk, setLogoOk] = useState(true)
  if (!GOOGLE_CLIENT_ID) return null
  return (
    <button type="button" className="google-btn" disabled={disabled} onClick={() => startGoogleLogin(from)}>
      {logoOk ? (
        <img src={G_LOGO} alt="" width="20" height="20" onError={() => setLogoOk(false)} />
      ) : (
        <span className="google-g" aria-hidden="true">
          G
        </span>
      )}
      <span>{t('login.google')}</span>
    </button>
  )
}
