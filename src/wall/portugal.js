// Contorno simplificado de Portugal continental (longitude, latitude), traçado à mão: serve para desenhar, não para medir.
const OUTLINE = [
  [-8.87, 41.87], [-8.64, 42.05], [-8.2, 42.15], [-8.16, 41.88], [-7.9, 41.88], [-7.42, 41.82], [-7.18, 41.9],
  [-6.98, 41.96], [-6.58, 41.95], [-6.52, 41.68], [-6.19, 41.58], [-6.48, 41.28], [-6.8, 41.03], [-6.93, 41.02],
  [-6.8, 40.85], [-6.82, 40.4], [-7.01, 40.2], [-6.87, 40.0], [-7.02, 39.67], [-7.54, 39.66], [-7.32, 39.4],
  [-6.98, 39.1], [-7.03, 38.88], [-7.26, 38.72], [-7.32, 38.44], [-7.12, 38.2], [-6.94, 38.18], [-7.05, 38.02],
  [-7.27, 37.98], [-7.51, 37.55], [-7.41, 37.18], [-7.65, 37.09], [-7.88, 36.96], [-8.25, 37.08], [-8.67, 37.09],
  [-8.98, 37.0], [-8.88, 37.3], [-8.79, 37.5], [-8.88, 37.95], [-8.78, 38.3], [-8.75, 38.48], [-8.92, 38.48],
  [-9.22, 38.41], [-9.22, 38.66], [-9.05, 38.68], [-8.94, 38.8], [-9.12, 38.72], [-9.42, 38.69], [-9.5, 38.78],
  [-9.41, 39.1], [-9.38, 39.36], [-9.08, 39.6], [-8.88, 40.15], [-8.72, 40.64], [-8.66, 41.15], [-8.8, 41.55],
]
// serras: longitude, latitude, altura, raio em graus
const RANGES = [
  [-7.6, 40.33, 1, 0.45], [-8.1, 41.8, 0.8, 0.4], [-6.8, 41.85, 0.7, 0.45], [-7.8, 41.3, 0.6, 0.4],
  [-8.6, 37.32, 0.5, 0.25], [-7.36, 39.32, 0.45, 0.22], [-7.95, 37.25, 0.35, 0.35],
]
const SQUASH = Math.cos((39.5 * Math.PI) / 180)
export const BOUNDS = { west: -9.5, east: -6.19, south: 36.96, north: 42.15 }
export const RATIO = ((BOUNDS.east - BOUNDS.west) * SQUASH) / (BOUNDS.north - BOUNDS.south)

export function isLand(lon, lat) {
  let inside = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]
    const [xj, yj] = OUTLINE[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
export const altitude = (lon, lat) =>
  RANGES.reduce((sum, [x, y, h, r]) => sum + h * Math.exp(-(((lon - x) * SQUASH) ** 2 + (lat - y) ** 2) / r ** 2), 0)
