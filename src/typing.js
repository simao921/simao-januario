// Jogo de escrever: recebe o estado e a letra, devolve o estado seguinte.
export const WORDS = ['scroll', 'golo', 'react', 'teclas', 'janeiro']
export const START = { word: 0, letter: 0, errors: 0, began: 0, time: 0 }

export function type(game, char, now) {
  const state = game.time ? START : game
  const word = WORDS[state.word]
  if (char.toLowerCase() !== word[state.letter]) return state.began ? { ...state, errors: state.errors + 1 } : state
  const began = state.began || now
  if (state.letter + 1 < word.length) return { ...state, began, letter: state.letter + 1 }
  if (state.word + 1 < WORDS.length) return { ...state, began, word: state.word + 1, letter: 0 }
  return { ...state, began, letter: word.length, time: now - began }
}

export function score({ word, errors, began, time }) {
  if (!began) return ''
  const wrong = `${errors} ${errors === 1 ? 'erro' : 'erros'}`
  if (!time) return `Palavra ${word + 1} de ${WORDS.length}, ${wrong}`
  return `${(time / 1000).toFixed(1).replace('.', ',')} segundos, ${wrong}. Escreve "${WORDS[0]}" para repetir.`
}
