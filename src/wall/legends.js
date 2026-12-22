import { CanvasTexture } from 'three'

// 64 casas de 8 × 8; a primeira fica vazia
export const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÇ0123456789{}()<>/\\;:=+-*.,?!"#%&@«´º'
export const code = (char) => Math.max(0, CHARS.indexOf(char))

export function legends() {
  const cell = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = cell * 8
  const g = canvas.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.fillStyle = '#fff'
  g.font = '650 92px "Archivo Variable", sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;[...CHARS].forEach((char, i) => g.fillText(char, ((i % 8) + 0.5) * cell, (Math.floor(i / 8) + 0.54) * cell))
  const map = new CanvasTexture(canvas)
  map.anisotropy = 4
  return map
}
