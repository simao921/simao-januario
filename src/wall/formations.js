import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { BOUNDS, RATIO, altitude, isLand } from './portugal.js'
import { CHARS, code } from './legends.js'
import { write } from './glyphs.js'

// profundidade a que fica cada cena: a câmara avança sempre
export const DEPTH = { wall: 0, web: -110, cube: -160, helix: -210, loop: -270, house: -330, floor: -400, city: -470, keyboard: -540, end: -610 }
export const TUBE = { radius: 5.1, start: 34, around: 32 }

const linear = (hex) => new Color(hex).toArray()
const BONE = linear('#efece5')
const GRAPHITE = linear('#2b2b2d')
const SOOT = linear('#1b1b1d')
const GREY = linear('#8f8c86')
const ORANGE = linear('#f04e1f')
const RUST = linear('#d8431a')
const GREEN = linear('#178456')
const LAMP = linear('#ffc65c')
const PINE = linear('#0f5e3e')
const LEAF = linear('#a8d8b0')
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * Math.min(1, t))

// acaso repetível: a parede sai igual em todas as visitas
const chance = (i, seed = 0) => {
  const x = Math.sin(i * 127.1 + seed * 311.7 + 1.3) * 43758.5453
  return x - Math.floor(x)
}
const legend = (i) => 1 + Math.floor(chance(i, 11) * (CHARS.length - 1))

// filas a mais à volta do ecrã, para a câmara se poder inclinar
const MARGIN = 2

export function layout(aspect) {
  const portrait = aspect < 1
  const narrow = aspect < 0.62
  // nunca menos de 32 linhas, para o nome caber em ecrãs ultralargos
  const width = narrow ? 33 : portrait ? 51 : Math.max(58, Math.round(aspect * 32))
  const height = Math.min(84, Math.round(width / aspect))
  const lines = (narrow ? ['SIMÃO', 'JANU', 'ÁRIO'] : ['SIMÃO', 'JANUÁRIO']).map((text) => write(text))
  const step = narrow ? 12 : 11
  const nameTop = portrait ? Math.round(height * 0.24) : Math.max(5, Math.round((height - 18) * 0.4))
  // fração do ecrã onde o nome acaba: a legenda começa daí para baixo
  const nameEnd = (nameTop + step * (lines.length - 1) + 7) / height
  return { portrait, width, height, cols: width + 2 * MARGIN, rows: height + 2 * MARGIN, frame: narrow ? 1 : 2, lines, step, nameTop, nameEnd }
}

// Teclado português: [letra, largura]; sem letra é tecla de função
const ROWS = [
  [['\\', 1], ...[...'1234567890'].map((c) => [c, 1]), ['?', 1], ['«', 1], ['', 2]],
  [['', 1.5], ...[...'QWERTYUIOP+´'].map((c) => [c, 1]), ['', 1.5]],
  [['', 1.75], ...[...'ASDFGHJKLÇº'].map((c) => [c, 1]), ['', 2.25]],
  [['', 1.25], ...[...'<ZXCVBNM,.-'].map((c) => [c, 1]), ['', 2.75]],
  [['', 1.25], ['', 1.25], ['', 1.25], ['', 6.25], ['', 1.25], ['', 1.25], ['', 1.25], ['', 1.25]],
]
export const KEYS = ROWS.flatMap((row, r) => {
  let x = 0
  return row.map(([char, wide]) => {
    const key = { char, wide, x: x + wide / 2 - 7.5, y: 2 - r }
    x += wide
    return key
  })
})

// cada forma só é calculada quando é precisa pela primeira vez, para a página abrir mais depressa
const lazy = (makers) => {
  const forms = []
  makers.forEach((maker, i) => {
    let form
    Object.defineProperty(forms, i, { enumerable: true, get: () => (form ??= maker()) })
  })
  return forms
}

export function build(aspect) {
  const L = layout(aspect)
  const P = L.portrait
  const n = L.cols * L.rows
  const home = (i) => {
    const c = i % L.cols
    const r = Math.floor(i / L.cols)
    return { c, r, x: c - (L.cols - 1) / 2, y: (L.rows - 1) / 2 - r }
  }
  const visible = ({ c, r }) => ({ c: c - MARGIN, r: r - MARGIN })
  const inFrame = (v) => Math.min(v.c, v.r, L.width - 1 - v.c, L.height - 1 - v.r) < L.frame

  // a tecla que falta na parede final
  const hole = { c: MARGIN + Math.round(L.width * (P ? 0.5 : 0.62)), r: MARGIN + Math.round(L.height * 0.5) }
  const key = hole.r * L.cols + hole.c

  const make = (place, options = {}) => {
    const f = {
      lift: 0, plane: null, p: new Float32Array(n * 3), q: new Float32Array(n * 4), size: new Float32Array(n),
      depth: new Float32Array(n), wide: new Float32Array(n), tint: new Float32Array(n * 3), face: new Float32Array(n * 2),
      delay: new Float32Array(n), ...options,
    }
    for (let i = 0; i < n; i++) {
      const t = { q: [0, 0, 0, 1], size: 1, depth: 1, wide: 1, tint: BONE, glyph: legend(i), ink: 0.4, delay: 0, ...place(i, home(i)) }
      f.p.set(t.p, i * 3)
      f.q.set(t.q, i * 4)
      f.size[i] = t.size
      f.depth[i] = t.depth
      f.wide[i] = t.wide
      const shade = 0.92 + chance(i, 5) * 0.12
      f.tint.set(t.tint.map((v) => Math.min(1, v * shade)), i * 3)
      f.face.set([t.glyph, t.ink], i * 2)
      f.delay[i] = Math.min(1, Math.max(0, t.delay))
    }
    return f
  }
  const away = (p) => ({ p, size: 0.01 })
  const radial = (h, x = 0, y = 0) => Math.hypot(h.x - x, h.y - y) / Math.hypot(L.cols, L.rows)
  const basis = new Matrix4()
  const turn = new Quaternion()
  const orient = (x, y, z) => turn.setFromRotationMatrix(basis.makeBasis(x, y, z)).toArray()
  // vira a tecla para `normal`, com `side` a servir de eixo x
  const facing = (normal, side) => orient(side, new Vector3().crossVectors(normal, side), normal)

  // antes do nome: as teclas chegam soltas
  const loose = () => make((i, h) => ({
    ...away([h.x * 1.25 + (chance(i, 1) - 0.5) * 10, h.y * 1.25 + (chance(i, 2) - 0.5) * 10, 14 + chance(i, 3) * 34]),
  }))

  // Início: o nome
  const { lines, step, nameTop } = L
  const nameLeft = Math.round((L.width - Math.max(...lines.map((l) => l.width))) / 2)
  const isName = (v) => lines.some(({ cells }, k) => cells.has(`${v.c - nameLeft},${v.r - nameTop - k * step}`))
  const name = () => make((i, h) => {
    const v = visible(h)
    const delay = radial(h) + chance(i) * 0.3
    if (isName(v)) return { p: [h.x, h.y, 0.55], tint: ORANGE, ink: 0.9, delay }
    return { p: [h.x, h.y, 0], tint: inFrame(v) ? GRAPHITE : BONE, ink: inFrame(v) ? 0.8 : 0.3, delay }
  }, { lift: 2.5, plane: 0 })

  // Idade
  const scale = P ? Math.floor((L.width - 6) / 9) : Math.min(4, Math.floor((L.height - 6) / 7))
  const age = write('14', scale)
  const ageLeft = P ? Math.round((L.width - age.width) / 2) : L.width - age.width - 6
  const ageTop = P ? Math.round(L.height * 0.13) : Math.round((L.height - 7 * scale) / 2)
  const fourteen = () => make((i, h) => {
    const v = visible(h)
    const on = age.cells.has(`${v.c - ageLeft},${v.r - ageTop}`)
    return {
      p: [h.x, h.y, on ? 1.1 : 0], tint: on ? BONE : chance(i, 7) > 0.85 ? RUST : ORANGE, ink: on ? 0.9 : 0.25,
      delay: (h.c + h.r) / (L.cols + L.rows),
    }
  }, { lift: 1.2, plane: 0 })

  // Portugal em relevo
  const cell = 0.5
  const mapRows = Math.floor(Math.sqrt(n / 0.6))
  const mapCols = Math.floor(n / mapRows)
  const land = mapRows - 6
  const mapX = P ? 0 : 12
  const mapY = P ? mapRows * cell * 0.24 : 0
  const country = () => make((i) => {
    const c = i % mapCols
    const r = Math.floor(i / mapCols)
    if (r >= mapRows) return away([mapX, mapY, -3])
    const x = c - (mapCols - 1) / 2
    const y = (mapRows - 1) / 2 - r
    const lon = (BOUNDS.west + BOUNDS.east) / 2 + ((x / land) * (BOUNDS.east - BOUNDS.west)) / RATIO
    const lat = (BOUNDS.south + BOUNDS.north) / 2 + (y / land) * (BOUNDS.north - BOUNDS.south)
    const p = [mapX + x * cell, mapY + y * cell, 0]
    const delay = (r / mapRows) * 0.6 + chance(i) * 0.4
    if (!isLand(lon, lat)) return { p, size: cell, depth: 0.5, tint: chance(i, 8) > 0.7 ? SOOT : GRAPHITE, ink: 0.2, delay }
    const high = altitude(lon, lat)
    return { p, size: cell, depth: 3 + high * 11, tint: mix(chance(i, 8) > 0.6 ? PINE : GREEN, LEAF, high * 0.8), ink: 0.6, delay }
  }, { lift: 5 })

  // Código: um túnel
  const tunnel = () => make((i) => {
    const a = i % TUBE.around
    const ring = Math.floor(i / TUBE.around)
    const angle = ((a + 0.5) / TUBE.around) * Math.PI * 2
    const inward = new Vector3(-Math.cos(angle), -Math.sin(angle), 0)
    const along = new Vector3(0, 0, 1)
    const band = (a + ring) % 16
    return {
      p: [-inward.x * TUBE.radius, -inward.y * TUBE.radius, TUBE.start - ring],
      q: orient(new Vector3().crossVectors(along, inward), along, inward),
      tint: band < 2 ? ORANGE : band === 8 ? BONE : ring % 9 === 0 ? GREY : GRAPHITE, ink: 1,
      delay: 0.7 - (ring / (n / TUBE.around)) * 0.7 + chance(i) * 0.3,
    }
  }, { lift: 2 })

  // Web: </> maciço
  const tag = write('</>', 4)
  const cells = [...tag.cells].map((c) => c.split(',').map(Number))
  const tagSize = P ? 0.34 : 0.4
  const tagX = P ? 0 : 9.5
  const web = () => make((i) => {
    const layer = Math.floor(i / cells.length)
    if (layer > 9) return away([tagX, 0, DEPTH.web])
    const [c, r] = cells[i % cells.length]
    return {
      p: [tagX + (c - tag.width / 2 + 0.5) * tagSize, (P ? 5 : 0) + (13.5 - r) * tagSize, DEPTH.web - layer * tagSize * 0.7],
      size: tagSize, tint: c > 18 && c < 42 ? ORANGE : BONE, ink: 0.8,
      delay: (c / tag.width) * 0.6 + chance(i) * 0.4,
    }
  }, { lift: 2.5 })

  // 3D: um cubo
  const side = Math.floor(Math.sqrt(n / 6))
  const cubeSize = 13 / side
  const cubeX = P ? 0 : 9
  const cubeY = P ? 6 : 0
  const X = new Vector3(1, 0, 0)
  const Y = new Vector3(0, 1, 0)
  const Z = new Vector3(0, 0, 1)
  const SIDES = [[Z, X, ORANGE], [X, Z.clone().negate(), GRAPHITE], [Y, X, GREEN], [Z.clone().negate(), X.clone().negate(), BONE], [X.clone().negate(), Z, GREY], [Y.clone().negate(), X, SOOT]]
  const cube = () => make((i) => {
    const f = Math.floor(i / (side * side))
    if (f > 5) return away([cubeX, cubeY, DEPTH.cube])
    const [normal, right, tint] = SIDES[f]
    const up = new Vector3().crossVectors(normal, right)
    const u = (i % side) - (side - 1) / 2
    const v = (Math.floor(i / side) % side) - (side - 1) / 2
    const at = normal.clone().multiplyScalar(6.5).addScaledVector(right, u * cubeSize).addScaledVector(up, v * cubeSize)
    return { p: [cubeX + at.x, cubeY + at.y, DEPTH.cube + at.z], q: orient(right, up, normal), size: cubeSize, tint, ink: 0.7, delay: f / 9 + chance(i) * 0.4 }
  }, { lift: 2.5 })

  // Ferramentas: duas fitas enroladas, ligadas por degraus
  const helixX = P ? 0 : 10
  const helixY = P ? 10 : 0
  const strand = Math.floor((n * 0.42) / 5) * 5
  const tilt = new Quaternion().setFromAxisAngle(Z, -0.32)
  const helix = () => make((i) => {
    const which = Math.floor(i / strand)
    let at, normal, tangent, extra
    if (which < 2) {
      const k = i % strand
      const t = Math.floor(k / 5) / (strand / 5)
      const a = t * Math.PI * 7 + which * Math.PI
      normal = new Vector3(Math.cos(a), 0, Math.sin(a))
      tangent = new Vector3(-Math.sin(a), 0, Math.cos(a)).negate()
      at = normal.clone().multiplyScalar(4.6)
      at.y = (t - 0.5) * 30 + ((k % 5) - 2) * 0.56
      extra = { size: 0.56, tint: which ? BONE : ORANGE, delay: t * 0.7 + chance(i) * 0.3 }
    } else {
      const k = i - strand * 2
      const rung = Math.floor(k / 24)
      const total = Math.floor((n - strand * 2) / 24)
      if (rung >= total) return away([helixX, helixY, DEPTH.helix])
      const t = (rung + 0.5) / total
      const a = t * Math.PI * 7
      const along = new Vector3(Math.cos(a), 0, Math.sin(a))
      tangent = along
      normal = new Vector3(-Math.sin(a), 0, Math.cos(a))
      at = along.clone().multiplyScalar(((k % 24) - 11.5) * 0.36)
      at.y = (t - 0.5) * 30
      extra = { size: 0.36, tint: GREEN, delay: t * 0.7 + chance(i) * 0.3 }
    }
    at.applyQuaternion(tilt)
    return { p: [helixX + at.x, helixY + at.y, DEPTH.helix + at.z], q: facing(normal.applyQuaternion(tilt), tangent.clone().applyQuaternion(tilt)), ink: 0.8, ...extra }
  }, { lift: 3 })

  // Ciclo: um tubo em forma de infinito, que passa por cima de si próprio
  const loopX = P ? 0 : 10.5
  const loopY = P ? 9 : 0
  const reach = P ? 8 : 12
  const curve = (t) => {
    const d = 1 + Math.sin(t) ** 2
    return new Vector3((reach * Math.cos(t)) / d, (reach * 1.25 * Math.sin(t) * Math.cos(t)) / d, Math.sin(t) * 2)
  }
  // pontos à mesma distância uns dos outros ao longo da curva
  const around20 = 20
  const fine = Array.from({ length: 3000 }, (_, k) => curve((k / 3000) * Math.PI * 2))
  const gaps = fine.map((point, k) => point.distanceTo(fine[(k + 1) % fine.length]))
  const length = gaps.reduce((sum, gap) => sum + gap, 0)
  // nunca mais anéis do que as teclas chegam para encher, senão a volta não fecha
  const pace = length / Math.min(Math.round(length / 0.5), Math.floor(n / around20))
  const track = []
  let walked = 0
  fine.forEach((point, k) => {
    if (walked >= track.length * pace - 1e-6) track.push(point)
    walked += gaps[k]
  })
  const STEPS = [BONE, GREEN, SOOT, GREY]
  const loop = () => make((i) => {
    const a = Math.floor(i / around20)
    if (a >= track.length) return away([loopX, loopY, DEPTH.loop])
    const along = track[(a + 1) % track.length].clone().sub(track[(a - 1 + track.length) % track.length]).normalize()
    const out = new Vector3().crossVectors(along, Z).normalize()
    const over = new Vector3().crossVectors(out, along)
    const b = ((i % around20) / around20) * Math.PI * 2
    const normal = out.clone().multiplyScalar(Math.cos(b)).addScaledVector(over, Math.sin(b))
    const at = track[a].clone().addScaledVector(normal, 1.6)
    return {
      p: [loopX + at.x, loopY + at.y, DEPTH.loop + at.z], q: facing(normal, along), size: 0.5, ink: 0.8,
      tint: STEPS[Math.floor((a / track.length) * 4)], delay: (a / track.length) * 0.6 + chance(i) * 0.4,
    }
  }, { lift: 3 })

  // Marta's Home: uma casa com jardim; o telhado são as primeiras teclas, para aterrar à parte
  const houseX = P ? 0 : 10
  const ground = P ? 4 : -6
  const brick = 0.6
  const W = 20
  const D = 14
  const H = 11
  const halfW = (W * brick) / 2
  const halfD = (D * brick) / 2
  const eaves = H * brick
  const pitch = 0.72
  const rise = Math.tan(pitch)
  const ridge = eaves + halfD * rise
  const parts = []
  const add = (x, y, z, q, tint, extra) => parts.push({ p: [houseX + x, ground + y, DEPTH.house + z], q, size: brick, tint, ink: 0.7, ...extra })
  for (const way of [1, -1]) {
    const slope = facing(new Vector3(0, Math.cos(pitch), Math.sin(pitch) * way), X)
    for (let u = 0.3; u < (halfD + 0.9) / Math.cos(pitch); u += brick)
      for (let c = -1; c <= W; c++)
        add((c - (W - 1) / 2) * brick, ridge + 0.25 - u * Math.sin(pitch), u * Math.cos(pitch) * way, slope, chance(parts.length, 7) > 0.8 ? RUST : ORANGE)
  }
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) add(2.6 + dx * brick, ridge - 0.4, -1.6 + dz * brick, facing(Y, X), GRAPHITE, { depth: 10 })
  const roof = parts.length
  const window = (c, r, from) => r >= 4 && r <= 7 && c >= from && c < from + 4
  for (let r = 0; r < H; r++) {
    const y = (r + 0.5) * brick
    for (let c = 0; c < W; c++) {
      const x = (c - (W - 1) / 2) * brick
      const door = r < 7 && c >= 8 && c < 12
      add(x, y, halfD, facing(Z, X), door ? GREEN : window(c, r, 2) || window(c, r, 14) ? LAMP : BONE)
      add(-x, y, -halfD, facing(Z.clone().negate(), X.clone().negate()), window(c, r, 8) ? LAMP : BONE)
    }
  }
  for (let r = 0; r < 24; r++) {
    const y = (r + 0.5) * brick
    for (let c = 0; c < D; c++) {
      const z = (c - (D - 1) / 2) * brick
      // por cima das paredes, o triângulo até ao telhado
      if (y > eaves && y + Math.abs(z) * rise > ridge - 0.2) continue
      add(halfW, y, z, facing(X, Z.clone().negate()), window(c, r, 5) ? LAMP : BONE)
      add(-halfW, y, z, facing(X.clone().negate(), Z), window(c, r, 5) ? LAMP : BONE)
    }
  }
  for (const [tx, tz, ty] of [[-9.2, 2.5, 3], [9.4, 3.4, 2.4], [8.2, -4.5, 3.4]]) {
    add(tx, ty / 2, tz, facing(Y, X), GRAPHITE, { depth: ty / (0.55 * brick) })
    for (let k = 0; k < 64; k++) {
      const y = 1 - ((k + 0.5) / 64) * 2
      const r = Math.sqrt(1 - y * y)
      const normal = new Vector3(Math.cos(k * 2.399963) * r, y, Math.sin(k * 2.399963) * r)
      const across = new Vector3(-Math.sin(k * 2.399963), 0, Math.cos(k * 2.399963)).negate()
      add(tx + normal.x * 1.25, ty + 0.9 + normal.y * 1.35, tz + normal.z * 1.25, facing(normal, across), chance(k, 2) > 0.5 ? GREEN : PINE)
    }
  }
  const grass = n - parts.length
  const perRow = Math.ceil(Math.sqrt(grass * 1.25))
  const gap = 27 / perRow
  const house = () => make((i) => {
    if (i < parts.length) return { ...parts[i], delay: i < roof ? 0.5 + chance(i) * 0.3 : chance(i) * 0.6 }
    const k = i - parts.length
    const x = ((k % perRow) - (perRow - 1) / 2) * gap
    // a fila que ficar incompleta fica atrás da casa
    const z = (grass / perRow / 2 - Math.floor(k / perRow)) * gap
    const walk = Math.abs(x) < 1.3 && z > halfD
    return {
      p: [houseX + x, ground - 0.3, DEPTH.house + z], q: facing(Y, X), size: gap, depth: 0.6,
      tint: walk ? BONE : chance(i, 3) > 0.6 ? PINE : GREEN, ink: 0.25, delay: chance(i) * 0.6,
    }
  }, { lift: 3 })

  // Ecrãs: um chão ondulado por baixo das imagens
  const wide = Math.ceil(Math.sqrt(n * 0.8))
  const floor = () => make((i) => {
    const x = ((i % wide) - (wide - 1) / 2) * 1.35
    const z = Math.floor(i / wide) * 1.35
    const wave = Math.sin(x * 0.22) * 1.1 + Math.sin(z * 0.19 + x * 0.08) * 1.3
    return {
      p: [x, -9 + wave, DEPTH.floor + 16 - z], q: facing(Y, X), size: 1.3, ink: 0.7,
      tint: chance(i, 6) > 0.95 ? ORANGE : chance(i, 6) > 0.9 ? GREEN : GRAPHITE, delay: (z / 80) * 0.6 + chance(i) * 0.3,
    }
  }, { lift: 2.5 })

  // Números: uma cidade em que cada prédio é uma tecla esticada
  const block = P ? 0.42 : 0.44
  const streets = Math.ceil(Math.sqrt(n * 1.3))
  const cityX = P ? 0 : 12
  const cityY = P ? 5 : -4
  const city = () => make((i) => {
    const c = i % streets
    const r = Math.floor(i / streets)
    const x = (c - (streets - 1) / 2) * block
    const z = (r - n / streets / 2) * block
    const middle = Math.exp(-((x / (streets * block * 0.28)) ** 2 + (z / (streets * block * 0.24)) ** 2))
    // de quatro em quatro há uma rua
    const street = c % 5 === 0 || r % 5 === 0
    const height = street ? 0.12 : 0.3 + middle * (1 + chance(Math.floor(c / 5) * 31 + Math.floor(r / 5), 3) * 7) * (0.6 + chance(i, 2) * 0.4) * (P ? 0.75 : 1)
    const pick = chance(i, 6)
    return {
      p: [cityX + x, cityY + height / 2, DEPTH.city + z], q: facing(Y, X), size: block, depth: height / (0.55 * block), ink: street ? 0 : 0.8,
      tint: street ? GREY : pick > 0.9 ? ORANGE : pick > 0.82 ? GREEN : pick > 0.55 ? BONE : GRAPHITE,
      delay: (1 - middle) * 0.5 + chance(i) * 0.4,
    }
  }, { lift: 2.5 })

  // Teclado
  const unit = 2.3
  const boardX = P ? 0 : 13
  const boardY = P ? 9 : 0
  const plateCols = 37
  const plate = plateCols * 14
  const keyboard = () => make((i) => {
    if (i < KEYS.length) {
      const { char, wide: w, x, y } = KEYS[i]
      const accent = !char && w === 2.25
      return {
        p: [boardX + x * unit, boardY + y * unit, DEPTH.keyboard + 1.2], size: unit, wide: w, glyph: code(char || ' '), ink: 1,
        tint: accent ? GREEN : char || w > 6 ? BONE : GREY, delay: 0.3 + chance(i) * 0.5,
      }
    }
    const k = i - KEYS.length
    if (k < plate) return { p: [boardX + (k % plateCols) - (plateCols - 1) / 2, boardY + 6.5 - Math.floor(k / plateCols), DEPTH.keyboard], size: 1, tint: SOOT, glyph: 0, delay: chance(i) * 0.4 }
    // o resto forra o fundo, cor sobre cor
    const rest = n - KEYS.length - plate
    const cols = Math.ceil(Math.sqrt(rest * (P ? 0.55 : 1.7)))
    const gap = (P ? 60 : 118) / cols
    const c = (k - plate) % cols
    const r = Math.floor((k - plate) / cols)
    return {
      p: [(c - (cols - 1) / 2) * gap, (rest / cols / 2 - r) * gap, DEPTH.keyboard - 9], size: gap, tint: chance(i, 7) > 0.85 ? RUST : ORANGE, ink: 0.25,
      delay: chance(i) * 0.6,
    }
  }, { lift: 3, plane: DEPTH.keyboard + 1.2, sink: true })

  // Fim: a parede com um lugar vazio
  const spot = home(key)
  const last = () => make((i, h) => {
    if (i === key) return { p: [h.x + 1.15, h.y + 1.1, DEPTH.end + 2], tint: BONE, glyph: code('+'), ink: 1, delay: 0.6 }
    return {
      p: [h.x, h.y, DEPTH.end], tint: inFrame(visible(h)) ? ORANGE : chance(i, 7) > 0.85 ? SOOT : GRAPHITE, ink: 0.16,
      delay: radial(h, spot.x, spot.y) * 0.8 + chance(i) * 0.2,
    }
  }, { lift: 3, plane: DEPTH.end })

  return {
    ...L, n, key, roof, spot, map: { w: mapCols * cell, h: mapRows * cell },
    forms: lazy([loose, name, fourteen, country, tunnel, web, cube, helix, loop, house, floor, city, keyboard, last]),
  }
}
