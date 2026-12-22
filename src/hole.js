// Buraco negro: puxa enquanto se carrega e explode quando se larga. Só contas, sem 3D nem página.
import { clamp } from './motion.js'

export const createHole = () => ({ held: false, pull: 0, clock: 0, strength: 0, since: Infinity, x: 0, y: 0 })

export function hold(hole, x, y) {
  Object.assign(hole, { held: true, x, y })
}

// largar: quanto mais puxou, maior a explosão; um toque rápido dá só uma onda
export function release(hole) {
  if (!hole.held) return 0
  hole.held = false
  return blast(hole, 0.45 + hole.pull)
}

export function blast(hole, strength, x = hole.x, y = hole.y) {
  Object.assign(hole, { strength, since: 0, x, y })
  return strength
}

export const force = (hole) => hole.strength * (1 - Math.exp(-hole.since * 14)) * Math.exp(-hole.since * 2.3)
export const flash = (hole) => clamp(hole.strength - 0.45) * Math.exp(-hole.since * 7)
export const active = (hole) => hole.held || hole.pull > 0.002 || hole.since < 3.2

export function step(hole, dt) {
  hole.clock += dt
  hole.since += dt
  hole.pull = hole.held ? Math.min(1, hole.pull + dt / 1.6) : hole.pull * Math.exp(-dt * 8)
}

// o fundo escurece com o buraco e clareia no instante da explosão
export function shade(color, hole) {
  const dark = hole.pull * 0.94
  const light = flash(hole) * 0.9
  return color.map((v, i) => {
    const night = v + ([9, 7, 8][i] - v) * dark
    return Math.round(night + ([255, 236, 214][i] - night) * light)
  })
}
