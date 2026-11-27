import { useEffect, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ErrorMessage, Loading } from '../components/Feedback'
import { api } from '../lib/api'
import { CATEGORY_SLUG_BY_NAME, tr, useI18n } from '../lib/i18n'
import { statusColor } from '../lib/status'

// Colores de las barras (cada categoría y localidad tiene el suyo; la leyenda los explica)
const PALETTE = ['#16A34A', '#CA8A04', '#DC2626', '#2563EB', '#7C3AED', '#0891B2', '#DB2777']

function formatDuration(hours) {
  if (hours === null || hours === undefined) return tr('stats.noData')
  if (hours < 48) return tr('stats.hours', { n: hours })
  return tr('stats.days', { n: (hours / 24).toFixed(1) })
}

/** Etiqueta del eje X en varias líneas para que los nombres largos no se monten. */
function WrappedTick({ x, y, payload }) {
  const words = String(payload.value).split(/[\s-]+/)
  const lines = []
  for (const w of words) {
    const last = lines[lines.length - 1]
    if (last && (last + ' ' + w).length <= 11) lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  return (
    <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill="#4A5568">
      {lines.slice(0, 3).map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

/** Etiqueta inclinada: se usa cuando hay muchas barras para que los nombres no se monten. */
function AngledTick({ x, y, payload }) {
  const text = String(payload.value)
  const label = text.length > 16 ? `${text.slice(0, 15)}…` : text
  return (
    <text x={x} y={y + 8} transform={`rotate(-35 ${x} ${y + 8})`} textAnchor="end" fontSize={11} fill="#4A5568">
      {label}
    </text>
  )
}

/** Tarjeta de gráfica: leyenda con círculos a la izquierda, barras verticales a la derecha. */
function ChartBlock({ id, title, data, valueKey = 'count', unit = '', highlighted }) {
  const { t } = useI18n()
  const angled = data.length > 3
  return (
    <section id={id} className={`card chart-card tilt ${highlighted ? 'is-highlighted' : ''}`} tabIndex={-1} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} className="h3">
        {title}
      </h2>
      {data.length === 0 ? (
        <p className="muted">{t('stats.empty')}</p>
      ) : (
        <div className="chart-body">
          <ul className="chart-legend" aria-label={t('stats.legend', { t: title })}>
            {data.map((d) => (
              <li key={d.name}>
                <span className="legend-dot" style={{ background: d.color }} aria-hidden="true" />
                <span className="legend-name">{d.name}</span>
                <strong className="legend-value">
                  {d[valueKey]}
                  {unit}
                </strong>
              </li>
            ))}
          </ul>
          <div className="chart-plot" aria-hidden="true">
            <ResponsiveContainer width="100%" height={angled ? 290 : 260}>
              <BarChart data={data} margin={{ top: 24, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  height={angled ? 78 : 48}
                  tick={angled ? <AngledTick /> : <WrappedTick />}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={40} />
                <Tooltip cursor={{ fill: 'rgba(16, 35, 63, 0.06)' }} formatter={(v) => [`${v}${unit}`, title]} />
                <Bar dataKey={valueKey} radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                  <LabelList dataKey={valueKey} position="top" fontSize={13} fontWeight={700} fill="#10233F" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  )
}

export function StatsPage() {
  const { t } = useI18n()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)
  const [highlight, setHighlight] = useState('')
  const timer = useRef(null)

  useEffect(() => {
    api('/api/stats').then(setStats).catch(setError)
    return () => window.clearTimeout(timer.current)
  }, [])

  // Al presionar una tarjeta: baja hasta su gráfica y la resalta unos segundos
  function goToChart(chartId) {
    const el = document.getElementById(chartId)
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    el.focus({ preventScroll: true })
    setHighlight(chartId)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHighlight(''), 2600)
  }

  if (error) return <ErrorMessage error={error} />
  if (!stats) return <Loading text={t('stats.loading')} />

  const byStatus = stats.by_status.map((s) => ({ name: t(`status.${s.status}`), count: s.count, color: statusColor(s.status) }))
  const catName = (name) => (CATEGORY_SLUG_BY_NAME[name] ? t(`cat.${CATEGORY_SLUG_BY_NAME[name]}`) : name)
  const byCategory = stats.by_category.map((c, i) => ({ ...c, name: catName(c.name), color: PALETTE[i % PALETTE.length] }))
  const byLocality = stats.by_locality.map((l, i) => ({ ...l, color: PALETTE[i % PALETTE.length] }))
  const hoursByCategory = (stats.avg_hours_by_category || []).map((c, i) => ({ ...c, name: catName(c.name), color: PALETTE[i % PALETTE.length] }))

  const kpis = [
    { value: stats.total, label: t('stats.kpi.total'), chart: 'grafica-categoria' },
    { value: `${stats.resolved_pct}%`, label: t('stats.kpi.resolved'), chart: 'grafica-estado' },
    { value: formatDuration(stats.avg_resolution_hours), label: t('stats.kpi.time'), chart: 'grafica-tiempo' },
  ]

  return (
    <>
      <h1>{t('stats.title')}</h1>
      <p className="lead">{t('stats.lead')}</p>
      <div className="kpis">
        {kpis.map((k) => (
          <button key={k.chart} type="button" className="kpi tilt" onClick={() => goToChart(k.chart)}>
            <span className="kpi-value">{k.value}</span>
            <span className="kpi-label">{k.label}</span>
            <span className="kpi-hint">{t('stats.seeChart')}</span>
          </button>
        ))}
      </div>
      <div className="charts">
        <ChartBlock id="grafica-estado" title={t('stats.byStatus')} data={byStatus} highlighted={highlight === 'grafica-estado'} />
        <ChartBlock id="grafica-categoria" title={t('stats.byCategory')} data={byCategory} highlighted={highlight === 'grafica-categoria'} />
        <ChartBlock
          id="grafica-tiempo"
          title={t('stats.hoursByCategory')}
          data={hoursByCategory}
          valueKey="hours"
          unit=" h"
          highlighted={highlight === 'grafica-tiempo'}
        />
        <ChartBlock id="grafica-localidad" title={t('stats.byLocality')} data={byLocality} highlighted={highlight === 'grafica-localidad'} />
      </div>
    </>
  )
}
