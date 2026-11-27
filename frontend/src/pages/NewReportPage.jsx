import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ErrorMessage, Loading } from '../components/Feedback'
import { IconSelect } from '../components/IconSelect'
import { LocationPicker } from '../components/LocationPicker'
import { api } from '../lib/api'
import { insideBarranquilla } from '../lib/config'
import { categoryName, useI18n } from '../lib/i18n'
import { LOCALITY_COLORS, categoryColor } from '../lib/icons'
import { localityAt } from '../lib/localities'

const MAX_MB = 5
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

export function NewReportPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [meta, setMeta] = useState(null)
  const [form, setForm] = useState({ category: '', title: '', description: '', locality: '' })
  const [point, setPoint] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/api/meta').then(setMeta).catch(setError)
  }, [])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setValue = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const [autoLocality, setAutoLocality] = useState('')

  // Al marcar el punto (mapa, GPS o dirección) se llena la localidad automáticamente
  function choosePoint(p) {
    setPoint(p)
    localityAt(p.lat, p.lng).then((loc) => {
      if (loc && meta?.localities.includes(loc)) {
        setForm((f) => ({ ...f, locality: loc }))
        setAutoLocality(loc)
      }
    })
  }

  function handlePhoto(e) {
    const file = e.target.files?.[0]
    setFieldErrors((fe) => ({ ...fe, photo: undefined }))
    if (preview) URL.revokeObjectURL(preview)
    if (!file) {
      setPhoto(null)
      setPreview('')
      return
    }
    if (!ACCEPTED.includes(file.type)) {
      setFieldErrors((fe) => ({ ...fe, photo: t('new.err.photoType') }))
      e.target.value = ''
      setPhoto(null)
      setPreview('')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setFieldErrors((fe) => ({ ...fe, photo: t('new.err.photoSize', { n: MAX_MB }) }))
      e.target.value = ''
      setPhoto(null)
      setPreview('')
      return
    }
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  // Validación en el navegador = solo ayuda. El backend vuelve a validar todo.
  function validate() {
    const fe = {}
    if (!form.category) fe.category = t('new.err.category')
    if (form.title.trim().length < 5) fe.title = t('new.err.title')
    if (form.description.trim().length < 10) fe.description = t('new.err.description')
    if (!form.locality) fe.locality = t('new.err.locality')
    if (!point) fe.location = t('new.err.point')
    else if (!insideBarranquilla(point.lat, point.lng)) fe.location = t('new.err.outside')
    return fe
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    const fe = validate()
    setFieldErrors(fe)
    if (Object.keys(fe).length) {
      setError(t('new.err.review'))
      return
    }
    const body = new FormData()
    body.append('category', form.category)
    body.append('title', form.title.trim())
    body.append('description', form.description.trim())
    body.append('locality', form.locality)
    body.append('latitude', String(point.lat))
    body.append('longitude', String(point.lng))
    if (photo) body.append('photo', photo)

    setBusy(true)
    try {
      const report = await api('/api/reports', { method: 'POST', body, auth: true })
      navigate(`/reportes/${report.id}`, { state: { created: true } })
    } catch (err) {
      setError(err)
      if (err.details) {
        setFieldErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, [].concat(v).join(' ')])))
      }
    } finally {
      setBusy(false)
    }
  }

  if (!meta && !error) return <Loading />

  const fieldError = (key) =>
    fieldErrors[key] ? (
      <span className="field-error" id={`${key}-error`}>
        {fieldErrors[key]}
      </span>
    ) : null

  return (
    <section className="narrow-wide">
      <h1>{t('new.title')}</h1>
      <p className="muted">{t('new.intro')}</p>
      <ErrorMessage error={error} />
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <IconSelect
            label={t('new.category')}
            value={form.category}
            onChange={setValue('category')}
            invalid={!!fieldErrors.category}
            describedBy="category-error"
            options={[
              { value: '', label: t('new.chooseCategory'), icon: 'all' },
              ...(meta?.categories || []).map((c) => ({
                value: c.slug,
                label: categoryName(c),
                icon: c.slug,
                color: categoryColor(c.slug),
              })),
            ]}
          />
          {fieldError('category')}
        </div>
        <label>
          {t('new.titleLabel')}
          <input
            type="text"
            value={form.title}
            onChange={set('title')}
            maxLength={120}
            placeholder={t('new.titlePh')}
            aria-invalid={!!fieldErrors.title}
            aria-describedby="title-error"
          />
          {fieldError('title')}
        </label>
        <label>
          {t('new.description')}
          <textarea
            value={form.description}
            onChange={set('description')}
            maxLength={1000}
            rows={4}
            placeholder={t('new.descriptionPh')}
            aria-invalid={!!fieldErrors.description}
            aria-describedby="description-error description-count"
          />
          <span className="muted small" id="description-count">
            {form.description.length}/1000
          </span>
          {fieldError('description')}
        </label>
        <div className="field">
          <IconSelect
            label={t('new.locality')}
            value={form.locality}
            onChange={(v) => {
              setValue('locality')(v)
              setAutoLocality('')
            }}
            invalid={!!fieldErrors.locality}
            describedBy="locality-error"
            options={[
              { value: '', label: t('new.chooseLocality'), icon: 'all' },
              ...(meta?.localities || []).map((l) => ({ value: l, label: l, icon: 'pin', color: LOCALITY_COLORS[l] })),
            ]}
          />
          {autoLocality && form.locality === autoLocality && (
            <span className="muted small">{t('new.autoLocality', { loc: autoLocality })}</span>
          )}
          {fieldError('locality')}
        </div>
        <fieldset>
          <legend>{t('new.location')}</legend>
          <LocationPicker value={point} onChange={choosePoint} />
          {fieldError('location') || fieldError('latitude') || fieldError('longitude')}
        </fieldset>
        <label>
          {t('new.photo', { n: MAX_MB })}
          <input type="file" accept={ACCEPTED.join(',')} onChange={handlePhoto} aria-describedby="photo-error" />
          {fieldError('photo')}
        </label>
        {preview && <img className="photo-preview" src={preview} alt={t('new.photoPreview')} />}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? t('new.sending') : t('new.send')}
        </button>
      </form>
    </section>
  )
}
