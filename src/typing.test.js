import assert from 'node:assert/strict'
import test from 'node:test'
import { START, WORDS, score, type } from './typing.js'

const run = (text, from = START) => [...text].reduce((game, char, i) => type(game, char, 1000 + i * 100), from)

test('jogo: escrever tudo certo termina, sem erros e com o tempo certo', () => {
  const text = WORDS.join('')
  const end = run(text)
  assert.equal(end.time, (text.length - 1) * 100)
  assert.equal(end.errors, 0)
  assert.match(score(end), /^2,7 segundos, 0 erros/)
})

test('jogo: só conta erros depois de começar e não avança com a letra errada', () => {
  assert.deepEqual(run('xyz'), START)
  const game = run('sx')
  assert.equal(game.errors, 1)
  assert.equal(game.letter, 1)
})

test('jogo: depois de acabar, a primeira letra recomeça', () => {
  const again = type(run(WORDS.join('')), 'S', 9000)
  assert.deepEqual({ ...again, began: 0 }, { ...START, letter: 1 })
})
