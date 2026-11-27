import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/authContext'
import { useI18n } from '../lib/i18n'
import { Loading } from './Feedback'

/** Solo deja pasar a usuarios con sesión. Las páginas públicas no usan esto. */
export function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />
  return children
}

/** Solo personal (staff/admin). Es una ayuda visual: el backend vuelve a verificar el rol. */
export function RequireStaff({ children }) {
  const { session, isStaff, loading } = useAuth()
  const { t } = useI18n()
  const location = useLocation()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />
  if (!isStaff) {
    return (
      <section>
        <h1>{t('guard.title')}</h1>
        <p>{t('guard.text')}</p>
      </section>
    )
  }
  return children
}
