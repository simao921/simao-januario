import assert from 'node:assert/strict'
import test from 'node:test'
import { active, blast, createHole, force, hold, release, shade, step } from './hole.js'

const run = (hole, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) step(hole, 1 / 60)
}

test('buraco negro: puxa até ao máximo, explode e acaba por parar', () => {
  const hole = createHole()
  assert.equal(active(hole), false)
  hold(hole, 10, 20)
  run(hole, 3)
  assert.equal(hole.pull, 1)
  release(hole)
  assert.equal(hole.strength, 1.45)
  run(hole, 0.2)
  assert.ok(force(hole) > 0.6)
  run(hole, 4)
  assert.ok(force(hole) < 0.01)
  assert.equal(active(hole), false)
})

test('buraco negro: largar sem ter carregado não faz nada', () => {
  const hole = createHole()
  release(hole)
  assert.equal(active(hole), false)
})

test('buraco negro: a cor volta à original e nunca sai de 0 a 255', () => {
  const hole = createHole()
  assert.deepEqual(shade([200, 100, 50], hole), [200, 100, 50])
  hold(hole, 0, 0)
  run(hole, 2)
  release(hole)
  for (let i = 0; i < 300; i++) {
    step(hole, 1 / 60)
    assert.ok(shade([200, 100, 50], hole).every((v) => v >= 0 && v <= 255))
  }
  assert.deepEqual(shade([200, 100, 50], hole), [200, 100, 50])
  blast(hole, 0.3)
  assert.equal(active(hole), true)
})
