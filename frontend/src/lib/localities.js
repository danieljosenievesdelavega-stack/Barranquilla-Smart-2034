// Límites aproximados de las localidades (public/localidades.geojson) y ubicación de un punto.
let promise = null

export function loadLocalities() {
  promise ??= fetch('/localidades.geojson')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
  return promise
}

function insideRing(lng, lat, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Nombre de la localidad que contiene el punto, o null. */
export async function localityAt(lat, lng) {
  const geo = await loadLocalities()
  const feature = geo?.features.find((f) => {
    const g = f.geometry
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
    return polygons.some((poly) => insideRing(lng, lat, poly[0]))
  })
  return feature?.properties.localidad || null
}
