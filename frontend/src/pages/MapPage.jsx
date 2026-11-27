import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, Loading } from '../components/Feedback'
import { ReportsMap } from '../components/ReportsMap'
import { CategoryChip } from '../components/CategoryChip'
import { IconSelect } from '../components/IconSelect'
import { StatusBadge } from '../components/StatusBadge'
import { api, formatDate } from '../lib/api'
import { LOCALITY_COLORS, categoryColor } from '../lib/icons'
import { categoryName, useI18n } from '../lib/i18n'
import { STATUS, STATUS_ORDER } from '../lib/status'

export function MapPage() {
  const { t, lang } = useI18n()
  const [meta, setMeta] = useState(null)
  const [reports, setReports] = useState(null)
  const [filters, setFilters] = useState({ status: '', category: '', locality: '' })
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/api/meta').then(setMeta).catch(setError)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v))
    // El backend devuelve los textos de los reportes traducidos al idioma elegido
    if (lang !== 'es') params.set('lang', lang)
    api(`/api/reports?${params}`)
      .then((data) => {
        setReports(data)
        setError(null)
      })
      .catch(setError)
  }, [filters, lang])

  const update = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))

  const statusOptions = [
    { value: '', label: t('common.all'), icon: 'all' },
    ...STATUS_ORDER.map((s) => ({ value: s, label: t(`status.${s}`), icon: s, color: STATUS[s].color })),
  ]
  const categoryOptions = [
    { value: '', label: t('common.allF'), icon: 'all' },
    ...(meta?.categories || []).map((c) => ({ value: c.slug, label: categoryName(c), icon: c.slug, color: categoryColor(c.slug) })),
  ]
  const localityOptions = [
    { value: '', label: t('common.allF'), icon: 'all' },
    ...(meta?.localities || []).map((l) => ({ value: l, label: l, icon: 'pin', color: LOCALITY_COLORS[l] })),
  ]

  return (
    <>
      <section className="hero">
        <div>
          <h1>{t('map.title')}</h1>
          <p className="lead">{t('map.lead')}</p>
        </div>
        <Link to="/reportar" className="btn btn-primary btn-report">
          {t('map.reportBtn')}
        </Link>
      </section>

      <form className="filters glass-panel" aria-label={t('filters.aria')} onSubmit={(e) => e.preventDefault()}>
        <IconSelect label={t('filters.status')} value={filters.status} onChange={update('status')} options={statusOptions} />
        <IconSelect label={t('filters.category')} value={filters.category} onChange={update('category')} options={categoryOptions} />
        <IconSelect label={t('filters.locality')} value={filters.locality} onChange={update('locality')} options={localityOptions} />
      </form>

      <ErrorMessage error={error} />
      {!reports && !error && <Loading text={t('map.loading')} />}

      {reports && (
        <div className="map-layout">
          <ReportsMap reports={reports} locality={filters.locality} tourism />
          <section aria-labelledby="lista-titulo">
            <h2 id="lista-titulo" className="h3">
              {t(reports.length === 1 ? 'map.count.one' : 'map.count.other', { n: reports.length })}
            </h2>
            <ul className="report-list">
              {reports.map((r) => (
                <li key={r.id} className="card tilt report-card" style={{ '--c': categoryColor(r.category.slug) }}>
                  <div className="row-between">
                    <CategoryChip category={r.category} />
                    <span className="muted small">{formatDate(r.created_at)}</span>
                  </div>
                  <h3 className="card-title">
                    <Link to={`/reportes/${r.id}`}>{r.title}</Link>
                  </h3>
                  <p className="row-between small">
                    <span className="muted">{r.locality}</span>
                    <StatusBadge status={r.status} />
                  </p>
                </li>
              ))}
              {reports.length === 0 && <li className="muted">{t('map.empty')}</li>}
            </ul>
          </section>
        </div>
      )}
    </>
  )
}
