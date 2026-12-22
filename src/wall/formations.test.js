import assert from 'node:assert/strict'
import test from 'node:test'
import { KEYS, build } from './formations.js'
import { CHARS, code } from './legends.js'
import { write } from './glyphs.js'
import { isLand } from './portugal.js'
import { virar } from './virar.js'
import { GALLERY, HOLD, LAST, SCENES, background, toScene, toScreens, travel } from '../motion.js'

for (const [label, aspect] of Object.entries({ computador: 16 / 9, ultralargo: 2.4, tablet: 0.75, quadrado: 1, deitado: 2.16, telemovel: 0.46 })) {
  test(`${label}: formações completas e finitas`, () => {
    const w = build(aspect)
    assert.equal(w.forms.length, SCENES + 1)
    for (const f of w.forms) {
      assert.ok([...f.p, ...f.q, ...f.tint, ...f.face, ...f.wide, ...f.size, ...f.delay].every(Number.isFinite))
      for (let i = 0; i < w.n; i++) assert.ok(Math.abs(Math.hypot(...f.q.slice(i * 4, i * 4 + 4)) - 1) < 1e-4)
    }
  })
  test(`${label}: o nome e o 14 cabem inteiros dentro da moldura`, () => {
    const w = build(aspect)
    const [, name, age] = w.forms
    // sobram pelo menos 4 filas para a legenda
    assert.ok((1 - w.nameEnd) * w.height - w.frame >= 4)
    const popped = (f, z) => [...f.delay.keys()].filter((i) => Math.abs(f.p[i * 3 + 2] - z) < 1e-4)
    assert.equal(popped(name, 0.55).length, write('SIMÃO').cells.size + write('JANUÁRIO').cells.size)
    assert.ok(popped(age, 1.1).length > 0)
    for (const i of [...popped(name, 0.55), ...popped(age, 1.1)]) {
      assert.ok(Math.abs(name.p[i * 3]) < w.width / 2 - w.frame)
      assert.ok(Math.abs(name.p[i * 3 + 1]) < w.height / 2 - w.frame)
    }
  })
}

test('virar: começa em 0, acaba numa volta inteira e nunca recua', () => {
  for (const delay of [0, 0.5, 1]) {
    assert.equal(virar(0, delay), 0)
    assert.equal(virar(1, delay), 2 * Math.PI)
    for (let q = 0; q < 1; q += 0.01) assert.ok(virar(q + 0.01, delay) >= virar(q, delay))
  }
})

test('mapa: cidades em terra, mar fora', () => {
  for (const [lon, lat] of [[-8.61, 41.15], [-8.42, 40.2], [-7.91, 38.57], [-7.93, 37.03], [-6.76, 41.8]]) assert.ok(isLand(lon, lat))
  for (const [lon, lat] of [[-9.6, 40], [-6, 40], [-8, 36.8]]) assert.ok(!isLand(lon, lat))
})

test('cenas: param para ler e o fundo nunca sai dos limites', () => {
  assert.deepEqual(travel(2 + HOLD / 2), { from: 2, t: 0 })
  for (let s = -1; s <= LAST; s += 0.05) assert.ok(background(s).every((v) => v >= 0 && v <= 255))
})

test('teclado português: 5 filas de 15 unidades e todas as letras com legenda', () => {
  const rows = Object.groupBy(KEYS, (k) => k.y)
  assert.equal(Object.keys(rows).length, 5)
  for (const row of Object.values(rows)) assert.equal(row.reduce((sum, k) => sum + k.wide, 0), 15)
  for (const { char } of KEYS) assert.ok(!char || code(char) > 0, char)
  assert.ok(CHARS.length <= 64)
  for (const char of 'QWERTYÇ0123456789') assert.equal(KEYS.filter((k) => k.char === char).length, 1)
})

test('casa: sobram teclas para o jardim e o telhado fica por cima das paredes', () => {
  for (const aspect of [0.46, 0.75, 1, 1.6, 1.85, 2.4]) {
    const w = build(aspect)
    const house = w.forms[9]
    assert.ok(house.size.every((v) => v > 0.1))
    const height = (from, to) => Math.max(...Array.from({ length: to - from }, (_, k) => house.p[(from + k) * 3 + 1]))
    assert.ok(w.roof > 300 && height(0, w.roof) > height(w.roof, w.roof + 400))
    const green = Array.from({ length: w.n }, (_, k) => house.tint[k * 3 + 1] > house.tint[k * 3]).filter(Boolean).length
    assert.ok(green > 500, `só ${green} teclas verdes`)
  }
})

test('ciclo: o infinito fecha-se sem falha na junção', () => {
  for (const aspect of [0.46, 0.75, 1, 1.6, 2.4]) {
    const { forms, n } = build(aspect)
    const f = forms[8]
    const rings = []
    for (let a = 0; a * 20 + 19 < n && f.size[a * 20 + 19] > 0.1; a++) {
      const middle = [0, 1, 2].map((k) => Array.from({ length: 20 }, (_, b) => f.p[(a * 20 + b) * 3 + k]).reduce((x, y) => x + y) / 20)
      rings.push(middle)
    }
    const gap = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]))
    assert.ok(gap(rings[0], rings.at(-1)) < gap(rings[0], rings[1]) * 1.2)
  }
})

test('scroll: a posição na página e a cena correspondem nos dois sentidos', () => {
  for (let s = 0; s <= LAST; s += 0.01) assert.ok(Math.abs(toScene(toScreens(s)) - s) < 1e-9)
  // cada projeto da galeria tem pelo menos um terço de ecrã de scroll
  assert.ok((toScreens(GALLERY.to) - toScreens(GALLERY.from)) / 6 > 0.33)
})
