import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import L from 'leaflet'
import { Circle, GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { findAlertZones, ALERT_RADIUS_M } from '../lib/clusters'
import { BARRANQUILLA_CENTER } from '../lib/config'
import { LOCALITY_COLORS, categoryColor, iconSvg, inkOn } from '../lib/icons'
import { categoryName, useI18n } from '../lib/i18n'
import { loadLocalities } from '../lib/localities'
import { TOURIST_SITES } from '../lib/tourism'
import { CategoryChip } from './CategoryChip'
import { StatusBadge } from './StatusBadge'

export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
export const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

// Un ícono por categoría (se crean una sola vez)
const markerCache = new Map()
function reportIcon(slug) {
  if (!markerCache.has(slug)) {
    const color = categoryColor(slug)
    markerCache.set(
      slug,
      L.divIcon({
        className: 'rep-marker',
        html: `<span class="rep-halo" style="--c:${color}"></span><span class="rep-pin anim-on" style="--c:${color};color:${inkOn(color)}">${iconSvg(slug, 18)}</span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -16],
      }),
    )
  }
  return markerCache.get(slug)
}

// Las zonas de seguridad se dibujan en rojo: son las "zonas rojas"
const RED = '#D81E2B'
function zoneColor(slug) {
  return slug === 'seguridad' ? RED : categoryColor(slug)
}

function alertIcon(slug, count) {
  const color = zoneColor(slug)
  return L.divIcon({
    className: 'alert-marker',
    html: `<span class="alert-ring" style="--c:${color}"></span><span class="alert-count" style="--c:${color};color:${inkOn(color)}">${count}</span>`,
    iconSize: [56, 56],
    iconAnchor: [28, 28],
  })
}

// Sitios turísticos: estrella dorada (distinta de los reportes)
const STAR =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>'
const tourIcon = L.divIcon({
  className: 'tour-marker',
  html: `<span class="tour-pin">${STAR}</span>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -14],
})

function FitTo({ feature }) {
  const map = useMap()
  useEffect(() => {
    if (!feature) return
    const bounds = L.geoJSON(feature).getBounds()
    if (bounds.isValid()) map.flyToBounds(bounds, { padding: [24, 24], duration: 0.8 })
  }, [feature, map])
  return null
}

/**
 * Mapa de reportes.
 * - Cada reporte es un marcador con el ícono animado de su categoría y un halo transparente que late.
 * - Si hay 3 o más reportes iguales a menos de 50 m, se dibuja un círculo de alerta de 50 m.
 * - Si se elige una localidad, se dibuja su borde.
 */
export function ReportsMap({ reports, height = 460, center = BARRANQUILLA_CENTER, zoom = 12, locality = '', tourism = false }) {
  const { t } = useI18n()
  const [showTourism, setShowTourism] = useState(true)
  const [geo, setGeo] = useState(null)
  const zones = useMemo(() => findAlertZones(reports), [reports])
  const redCount = zones.filter((z) => z.slug === 'seguridad').length

  useEffect(() => {
    if (locality) loadLocalities().then(setGeo)
  }, [locality])

  const feature = locality && geo ? geo.features.find((f) => f.properties.localidad === locality) : null
  const borderColor = LOCALITY_COLORS[locality] || '#0B4FC4'

  return (
    <div className="map-block">
      <div className="map-wrap" role="region" aria-label={t('map.aria')}>
        <MapContainer center={center} zoom={zoom} style={{ height }} scrollWheelZoom={false}>
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILES} />

          {feature && (
            <>
              <GeoJSON
                key={locality}
                data={feature}
                interactive={false}
                style={{
                  color: borderColor,
                  weight: 4,
                  opacity: 0.95,
                  fillColor: borderColor,
                  fillOpacity: 0.07,
                  className: 'locality-border',
                }}
              />
              <FitTo feature={feature} />
            </>
          )}

          {zones.map((z) => {
            const color = zoneColor(z.slug)
            const text =
              z.slug === 'seguridad'
                ? t('map.redTip', { n: z.count })
                : t('map.alertTip', { n: z.count, cat: categoryName({ slug: z.slug, name: z.name }) })
            return (
              <Fragment key={z.ids.join('-')}>
                <Circle
                  center={z.center}
                  radius={ALERT_RADIUS_M}
                  pathOptions={{ color, weight: 3, fillColor: color, fillOpacity: 0.22, dashArray: '6 5' }}
                />
                <Marker position={z.center} icon={alertIcon(z.slug, z.count)} title={text} keyboard={false} zIndexOffset={-100}>
                  <Tooltip direction="top" offset={[0, -24]}>
                    {text}
                  </Tooltip>
                </Marker>
              </Fragment>
            )
          })}

          {tourism &&
            showTourism &&
            TOURIST_SITES.map((site) => (
              <Marker
                key={site.id}
                position={[site.lat, site.lng]}
                icon={tourIcon}
                title={`${t('tour.badge')}: ${site.name}`}
                alt={`${t('tour.badge')}: ${site.name}`}
                zIndexOffset={-200}
              >
                <Popup>
                  <div className="popup-body">
                    <span className="tour-chip">★ {t(`tour.type.${site.type}`)}</span>
                    <strong className="popup-title" translate="no">
                      {site.name}
                    </strong>
                    <span className="muted small">{t('tour.badge')}</span>
                  </div>
                </Popup>
              </Marker>
            ))}

          {reports.map((r) => (
            <Marker
              key={r.id}
              position={[r.latitude, r.longitude]}
              icon={reportIcon(r.category.slug)}
              title={`${categoryName(r.category)}: ${r.title}`}
              alt={`${categoryName(r.category)}: ${r.title}`}
              riseOnHover
            >
              <Popup>
                <div className="popup-body">
                  <CategoryChip category={r.category} size="sm" />
                  <strong className="popup-title">{r.title}</strong>
                  <span className="muted small">{r.locality}</span>
                  <StatusBadge status={r.status} />
                  <Link to={`/reportes/${r.id}`}>{t('map.detail')}</Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      {(feature || zones.length > 0 || tourism) && (
        <p className="map-notes small muted">
          {tourism && (
            <button
              type="button"
              className={`tour-toggle ${showTourism ? 'is-on' : ''}`}
              aria-pressed={showTourism}
              onClick={() => setShowTourism((v) => !v)}
            >
              <span aria-hidden="true">★</span> {t('tour.layer')}
            </button>
          )}
          {feature && (
            <span>
              <span className="legend-line" style={{ '--c': borderColor }} aria-hidden="true" /> {t('map.border', { loc: locality })}
            </span>
          )}
          {redCount > 0 && (
            <span>
              <span className="legend-ring legend-ring-red" aria-hidden="true" /> {t('map.redZones', { n: redCount })}
            </span>
          )}
          {zones.length - redCount > 0 && (
            <span>
              <span className="legend-ring" aria-hidden="true" /> {t('map.zones', { n: zones.length - redCount })}
            </span>
          )}
        </p>
      )}
    </div>
  )
}
