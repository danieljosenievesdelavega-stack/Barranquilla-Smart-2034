import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { BARRANQUILLA_CENTER, insideBarranquilla } from '../lib/config'
import { api } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { OSM_ATTRIBUTION, OSM_TILES } from './ReportsMap'

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

function FlyTo({ point }) {
  const map = useMap()
  useEffect(() => {
    if (point) map.setView([point.lat, point.lng], Math.max(map.getZoom(), 15))
  }, [point, map])
  return null
}

/** Selector de ubicación: el ciudadano toca el mapa o usa la ubicación de su celular. */
export function LocationPicker({ value, onChange }) {
  const { t } = useI18n()
  const [geoMsg, setGeoMsg] = useState('')
  const [flyTarget, setFlyTarget] = useState(null)
  const [address, setAddress] = useState('')
  const [searching, setSearching] = useState(false)

  // Busca la dirección escrita y pone el punto en el mapa
  async function searchAddress(e) {
    e?.preventDefault()
    const q = address.trim()
    if (q.length < 3 || searching) return
    setSearching(true)
    setGeoMsg(t('picker.searchingAddr'))
    try {
      const r = await api(`/api/geocode?q=${encodeURIComponent(q)}`)
      const point = { lat: r.lat, lng: r.lng }
      onChange(point)
      setFlyTarget(point)
      setGeoMsg(t(r.exact ? 'picker.foundAddr' : 'picker.approx', { label: r.label }))
    } catch {
      setGeoMsg(t('picker.notFound'))
    } finally {
      setSearching(false)
    }
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setGeoMsg(t('picker.noGeo'))
      return
    }
    setGeoMsg(t('picker.searching'))
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        if (!insideBarranquilla(point.lat, point.lng)) {
          setGeoMsg(t('picker.outside'))
          return
        }
        setGeoMsg(t('picker.found'))
        onChange(point)
        setFlyTarget(point)
      },
      () => setGeoMsg(t('picker.failed')),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div>
      <label className="address-field">
        {t('picker.address')}
        <span className="address-row">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchAddress(e)}
            placeholder={t('picker.addressPh')}
            maxLength={160}
            autoComplete="street-address"
          />
          <button type="button" className="btn btn-secondary" onClick={searchAddress} disabled={searching || address.trim().length < 3}>
            {searching ? '…' : t('picker.search')}
          </button>
        </span>
      </label>
      <div className="row-between">
        <span className="muted small">{t('picker.hint')}</span>
        <button type="button" className="btn btn-secondary btn-small" onClick={locateMe}>
          {t('picker.useMine')}
        </button>
      </div>
      <div className="map-wrap" role="region" aria-label={t('picker.aria')}>
        <MapContainer center={BARRANQUILLA_CENTER} zoom={12} style={{ height: 320 }}>
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILES} />
          <ClickHandler onPick={onChange} />
          <FlyTo point={flyTarget} />
          {value && (
            <CircleMarker
              center={[value.lat, value.lng]}
              radius={10}
              pathOptions={{ color: '#0B1B33', weight: 3, fillColor: '#FFD60A', fillOpacity: 1 }}
            />
          )}
        </MapContainer>
      </div>
      <p className="small" aria-live="polite">
        {geoMsg ||
          (value
            ? t('picker.chosen', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) })
            : t('picker.none'))}
      </p>
    </div>
  )
}
