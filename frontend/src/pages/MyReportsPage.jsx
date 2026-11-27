import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, Loading } from '../components/Feedback'
import { CategoryChip } from '../components/CategoryChip'
import { StatusBadge } from '../components/StatusBadge'
import { categoryColor } from '../lib/icons'
import { api, formatDate } from '../lib/api'
import { useI18n } from '../lib/i18n'

export function MyReportsPage() {
  const { t, lang } = useI18n()
  const [reports, setReports] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const q = lang !== 'es' ? `?lang=${lang}` : ''
    api(`/api/me/reports${q}`, { auth: true }).then(setReports).catch(setError)
  }, [lang])

  if (error) return <ErrorMessage error={error} />
  if (!reports) return <Loading />

  return (
    <section>
      <h1>{t('my.title')}</h1>
      {reports.length === 0 ? (
        <p>
          {t('my.empty')} <Link to="/reportar">{t('my.emptyLink')}</Link>.
        </p>
      ) : (
        <ul className="report-list">
          {reports.map((r) => {
            const last = r.timeline?.[r.timeline.length - 1]
            return (
              <li key={r.id} className="card tilt report-card" style={{ '--c': categoryColor(r.category.slug) }}>
                <div className="row-between">
                  <CategoryChip category={r.category} />
                  <span className="muted small">{formatDate(r.updated_at)}</span>
                </div>
                <h2 className="card-title">
                  <Link to={`/reportes/${r.id}`}>{r.title}</Link>
                </h2>
                <p className="row-between small">
                  <span className="muted">{r.locality}</span>
                  <StatusBadge status={r.status} />
                </p>
                {last?.note && <p className="timeline-note">{t('my.lastNote', { note: last.note })}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
