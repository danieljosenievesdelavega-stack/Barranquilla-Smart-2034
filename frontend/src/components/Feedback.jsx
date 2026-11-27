import { useI18n } from '../lib/i18n'

export function Loading({ text }) {
  const { t } = useI18n()
  return (
    <p className="muted" role="status" aria-live="polite">
      {text || t('common.loading')}
    </p>
  )
}

export function ErrorMessage({ error }) {
  if (!error) return null
  const message = typeof error === 'string' ? error : error.message
  return (
    <div className="alert alert-error" role="alert">
      {message}
    </div>
  )
}

export function SuccessMessage({ children }) {
  if (!children) return null
  return (
    <div className="alert alert-success" role="status">
      {children}
    </div>
  )
}
