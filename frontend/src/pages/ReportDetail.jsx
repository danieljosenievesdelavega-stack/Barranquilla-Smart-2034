import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ErrorMessage, Loading, SuccessMessage } from '../components/Feedback'
import { ReportsMap } from '../components/ReportsMap'
import { CategoryChip } from '../components/CategoryChip'
import { StatusBadge } from '../components/StatusBadge'
import { Timeline } from '../components/Timeline'
import { api, formatDate } from '../lib/api'
import { categoryName, useI18n } from '../lib/i18n'

export function ReportDetail() {
  const { t, lang } = useI18n()
  const { id } = useParams()
  const location = useLocation()
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const q = lang !== 'es' ? `?lang=${lang}` : ''
    api(`/api/reports/${encodeURIComponent(id)}${q}`).then(setReport).catch(setError)
  }, [id, lang])

  if (error) return <ErrorMessage error={error} />
  if (!report) return <Loading />

  return (
    <article className="detail">
      <p>
        <Link to="/">← {t('common.backToMap')}</Link>
      </p>
      <SuccessMessage>{location.state?.created && t('detail.created')}</SuccessMessage>
      <div className="row-between">
        <span className="chip-row">
          <CategoryChip category={report.category} />
          <StatusBadge status={report.status} />
        </span>
        <span className="muted small">{t('detail.number', { n: report.id })}</span>
      </div>
      <h1>{report.title}</h1>
      <dl className="facts">
        <div>
          <dt>{t('detail.category')}</dt>
          <dd>{categoryName(report.category)}</dd>
        </div>
        <div>
          <dt>{t('detail.locality')}</dt>
          <dd>{report.locality}</dd>
        </div>
        <div>
          <dt>{t('detail.department')}</dt>
          <dd>{report.department || t('detail.unassigned')}</dd>
        </div>
        <div>
          <dt>{t('detail.createdAt')}</dt>
          <dd>{formatDate(report.created_at)}</dd>
        </div>
      </dl>
      <p className="description">{report.description}</p>
      <div className="detail-grid">
        {report.photo_url && (
          <img className="report-photo" src={report.photo_url} alt={t('detail.photoAlt', { t: report.title })} loading="lazy" />
        )}
        <ReportsMap reports={[report]} height={300} center={[report.latitude, report.longitude]} zoom={16} />
      </div>
      <h2 className="h3">{t('detail.followUp')}</h2>
      <Timeline items={report.timeline} />
    </article>
  )
}
