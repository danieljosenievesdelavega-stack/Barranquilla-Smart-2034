// Detecta zonas de alerta: 3 o más reportes de la MISMA categoría a menos de 50 metros entre sí.

export const ALERT_RADIUS_M = 50
export const ALERT_MIN_REPORTS = 3

/** Distancia en metros entre dos puntos (fórmula de Haversine). */
export function distanceMeters(a, b) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLng = rad(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Devuelve las zonas de alerta: [{ slug, name, count, center: [lat, lng], ids }].
 * Cada reporte cuenta en una sola zona. Se descartan los reportes resueltos o rechazados.
 */
export function findAlertZones(reports, radius = ALERT_RADIUS_M, min = ALERT_MIN_REPORTS) {
  const active = reports.filter((r) => r.status !== 'resuelto' && r.status !== 'rechazado')
  const used = new Set()
  const zones = []
  for (const seed of active) {
    if (used.has(seed.id)) continue
    const group = active.filter(
      (r) => !used.has(r.id) && r.category.slug === seed.category.slug && distanceMeters(seed, r) <= radius,
    )
    if (group.length < min) continue
    group.forEach((r) => used.add(r.id))
    const lat = group.reduce((s, r) => s + r.latitude, 0) / group.length
    const lng = group.reduce((s, r) => s + r.longitude, 0) / group.length
    zones.push({
      slug: seed.category.slug,
      name: seed.category.name,
      count: group.length,
      center: [lat, lng],
      ids: group.map((r) => r.id),
    })
  }
  return zones
}
