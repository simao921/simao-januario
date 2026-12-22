export const SCENES = 13
// ecrãs de scroll que cada cena ocupa
export const SCENE_SCREENS = 2.3
// ritmo com que a página segue o scroll: mais baixo é mais lento e suave
export const GLIDE = 4.5
// a última cena acaba a meio, já sem transição para outra
export const LAST = SCENES - 1 + 0.46

export const clamp = (x) => Math.min(1, Math.max(0, x))
export const ramp = (x, a, b) => clamp((x - a) / (b - a))
export const ease = (t) => t * t * (3 - 2 * t)

// A galeria tem scroll a mais, para dar tempo de ver cada projeto.
export const GALLERY = { from: 9.04, to: 9.44, extra: 2.4 }
export const toScreens = (s) => s * SCENE_SCREENS + GALLERY.extra * ramp(s, GALLERY.from, GALLERY.to)
export const toScene = (screens) => {
  const start = toScreens(GALLERY.from)
  const end = toScreens(GALLERY.to)
  if (screens <= start) return screens / SCENE_SCREENS
  if (screens >= end) return (screens - GALLERY.extra) / SCENE_SCREENS
  return GALLERY.from + ((screens - start) / (end - start)) * (GALLERY.to - GALLERY.from)
}

// A primeira parte de cada cena é para ler; a segunda leva as teclas para a cena seguinte.
export const HOLD = 0.42
export const travel = (s) => {
  const from = Math.floor(s)
  return { from, t: from >= SCENES - 1 ? 0 : ramp(s - from, HOLD, 1) }
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
// [fundo da cena, cor a meio da passagem para a seguinte]
const COLORS = [
  ['#cbc8c1', '#ee9a78'], // início
  ['#8f2a0c', '#efb59c'], // idade
  ['#e9e6df', '#dd5a31'], // Portugal
  ['#0c0c0d', '#0c3a27'], // código
  ['#0f5a3b', '#9fc2b0'], // web
  ['#e9e6df', '#1f8f5f'], // 3D
  ['#121213', '#8a2a0e'], // ferramentas
  ['#e8481c', '#f3a47f'], // ciclo
  ['#efd9b8', '#c2542f'], // casa
  ['#121213', '#dd5a31'], // ecrãs
  ['#e9e6df', '#ef8a66'], // números
  ['#e8481c', '#e8481c'], // teclado
  ['#e8481c', '#e8481c'], // fim
].map((pair) => pair.map(rgb))

export function background(s) {
  const { from, t } = travel(Math.max(0, Math.min(SCENES - 1, s)))
  const [a, between] = COLORS[from]
  const [b] = COLORS[Math.min(SCENES - 1, from + 1)]
  const [x, y, k] = t < 0.5 ? [a, between, t * 2] : [between, b, t * 2 - 1]
  return x.map((v, i) => Math.round(v + (y[i] - v) * k))
}
