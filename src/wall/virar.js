// O scroll vai de 0 a 1.
// Devolve o ângulo da tecla: uma volta.
export function virar(scroll, atraso) {
  const x = scroll * 1.6 - atraso * 0.6
  const t = Math.min(1, Math.max(0, x))
  return 2 * Math.PI * t * t * (3 - 2 * t)
}
