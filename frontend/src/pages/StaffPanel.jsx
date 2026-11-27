import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, Loading, SuccessMessage } from '../components/Feedback'
import { CategoryChip } from '../components/CategoryChip'
import { StatusBadge } from '../components/StatusBadge'
import { Timeline } from '../components/Timeline'
import { api, formatDate } from '../lib/api'
import { STATUS, STATUS_ORDER } from '../lib/status'

/** Panel del funcionario: revisar reportes y moverlos de estado. */
export function StaffPanel() {
  const [meta, setMeta] = useState(null)
  const [reports, setReports] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/api/meta').then(setMeta).catch(setError)
  }, [])

  const load = useCallback(() => {
    const qs = statusFilter ? `?status=${statusFilter}` : ''
    return api(`/api/admin/reports${qs}`, { auth: true })
      .then((data) => {
        setReports(data)
        setError(null)
      })
      .catch(setError)
  }, [statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const selected = reports?.find((r) => r.id === selectedId) || null

  // En celular el formulario queda debajo de la tabla: se baja hasta él
  function selectReport(id) {
    setSelectedId(id)
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      window.setTimeout(() => document.getElementById('revision')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
  }

  function handleUpdated(updated) {
    setReports((list) => list.map((r) => (r.id === updated.id ? updated : r)))
  }

  return (
    <section>
      <h1>Panel del funcionario</h1>
      <p className="muted">Revisa los reportes, decide si son válidos y avanza su estado. Cada cambio queda en el historial.</p>
      <ErrorMessage error={error} />
      <form className="filters" aria-label="Filtrar por estado" onSubmit={(e) => e.preventDefault()}>
        <label>
          Estado
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Todos</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS[s].label}
              </option>
            ))}
          </select>
        </label>
      </form>
      {!reports || !meta ? (
        !error && <Loading />
      ) : (
        <div className="panel-layout">
          <div className="table-wrap">
            <table className="table">
              <caption className="sr-only">Reportes para revisar</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Título</th>
                  <th scope="col" className="hide-sm">Categoría</th>
                  <th scope="col" className="hide-sm">Localidad</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="hide-sm">Creado</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className={r.id === selectedId ? 'is-selected' : ''}>
                    <td>{r.id}</td>
                    <td>
                      <button type="button" className="link-button" onClick={() => selectReport(r.id)}>
                        {r.title}
                      </button>
                    </td>
                    <td className="hide-sm">
                      <CategoryChip category={r.category} size="sm" />
                    </td>
                    <td className="hide-sm">{r.locality}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="small hide-sm">{formatDate(r.created_at)}</td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">
                      No hay reportes en este estado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <aside id="revision" className="card review" aria-live="polite">
            {selected ? (
              <ReviewForm key={`${selected.id}-${selected.status}`} report={selected} meta={meta} onUpdated={handleUpdated} />
            ) : (
              <p className="muted">Elige un reporte de la tabla para revisarlo.</p>
            )}
          </aside>
        </div>
      )}
    </section>
  )
}

function ReviewForm({ report, meta, onUpdated }) {
  const next = meta.transitions[report.status] || []
  const [status, setStatus] = useState(next[0] || '')
  const [departmentId, setDepartmentId] = useState(String(report.department_id || report.category.department_id || ''))
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const noteRequired = meta.note_required.includes(status)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setDone('')
    if (noteRequired && !note.trim()) {
      setError('Escribe una nota para explicar el motivo al ciudadano.')
      return
    }
    setBusy(true)
    try {
      const body = { status, note: note.trim() || null }
      if (status === 'asignado') body.department_id = Number(departmentId)
      const updated = await api(`/api/admin/reports/${report.id}`, { method: 'PATCH', body, auth: true })
      setDone(`Estado actualizado a «${STATUS[updated.status].label}».`)
      onUpdated(updated)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="row-between">
        <StatusBadge status={report.status} />
        <Link to={`/reportes/${report.id}`} className="small">
          Ver página pública
        </Link>
      </div>
      <h2 className="h3">{report.title}</h2>
      <p>{report.description}</p>
      <p className="small muted">
        {report.category.name} · {report.locality} · Reportado por: <strong>{report.author_email || 'Datos de demostración'}</strong>
      </p>
      {report.photo_url && <img className="report-photo" src={report.photo_url} alt={`Foto del reporte: ${report.title}`} />}
      <SuccessMessage>{done}</SuccessMessage>
      <ErrorMessage error={error} />
      {next.length === 0 ? (
        <p className="muted">Este reporte está en un estado final y ya no cambia.</p>
      ) : (
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Nuevo estado
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {next.map((s) => (
                <option key={s} value={s}>
                  {STATUS[s].label}
                </option>
              ))}
            </select>
          </label>
          {status === 'asignado' && (
            <label>
              Dependencia
              <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                {meta.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Nota {noteRequired ? '(obligatoria)' : '(opcional)'}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar cambio'}
          </button>
        </form>
      )}
      <h3 className="h4">Historial</h3>
      <Timeline items={report.timeline} />
    </div>
  )
}
