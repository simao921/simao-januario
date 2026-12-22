import { useEffect } from 'react'
import { LAST, SCENE_SCREENS, background, clamp, ease, ramp } from './motion.js'
import { active, blast, createHole, hold, release, shade, step } from './hole.js'
import { createSound } from './sound.js'
import { START, WORDS, score, type as play } from './typing.js'
import { virar } from './wall/virar.js'

const INTRO = 2.4 // segundos que a parede demora a montar-se à chegada

// Um só relógio: lê o scroll, suaviza-o e entrega a mesma posição ao 3D e aos textos.
export function useTimeline(root, canvas) {
  useEffect(() => {
    const main = root.current
    const scenes = [...main.querySelectorAll('.scene')]
    const dots = [...main.querySelectorAll('nav a')]
    const live = Object.fromEntries([...main.querySelectorAll('[data-live]')].map((el) => [el.dataset.live, el]))
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let wall
    let gone = false
    let id = 0
    let before = 0
    let intro = 0
    let s = null
    let current = -1
    let game = START
    let speed = 0
    let holding = 0
    const hole = createHole()
    const sound = createSound()
    const stage = main.querySelector('.stage')
    const button = main.querySelector('.sound')
    const board = scenes.findIndex((el) => el.classList.contains('teclado'))
    const lisbon = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' })
    const strip = main.querySelector('.projetos')

    const measured = () => {
      // medido na página e não em innerHeight, que muda com a barra do telemóvel
      const scene = (main.offsetHeight / (LAST * SCENE_SCREENS + 1)) * SCENE_SCREENS
      return Math.min(LAST, Math.max(0, window.scrollY / scene))
    }
    const read = () => (calm.matches ? Math.min(LAST, Math.round(measured())) : measured())

    const paint = (color) => {
      // o texto também cai no buraco
      stage.classList.toggle('falling', hole.pull > 0.002)
      stage.style.setProperty('--pull', hole.pull.toFixed(4))
      stage.style.setProperty('--hx', `${hole.x}px`)
      stage.style.setProperty('--hy', `${hole.y}px`)
      main.style.setProperty('--bg', `rgb(${color.join(' ')})`)
      scenes.forEach((el, i) => {
        const enter = i === 0 ? ease(ramp(intro, 0.55, 1)) : ease(ramp(s, i - 0.24, i + 0.02))
        const leave = i === scenes.length - 1 ? 0 : ease(ramp(s, i + 0.4, i + 0.58))
        el.style.setProperty('--in', enter.toFixed(4))
        el.style.setProperty('--out', leave.toFixed(4))
        el.classList.toggle('on', enter > 0.5 && leave < 0.5)
      })
      // as imagens andam sempre com o scroll, também com movimento reduzido: é a única forma de as ver todas
      const screens = scenes.indexOf(strip)
      strip.style.setProperty('--p', ramp(calm.matches ? measured() : s, screens - 0.12, screens + 0.44).toFixed(4))
      const now = Math.min(scenes.length - 1, Math.floor(s + 0.3))
      if (now !== current) {
        current = now
        main.dataset.scene = now
        dots.forEach((dot, i) => (i === now ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current')))
      }
      // o valor mostrado é o progresso real dentro da cena do código
      const local = ramp(s, 2.8, 3.55)
      live.scroll.textContent = local.toFixed(3)
      live.angle.textContent = `${Math.round((virar(local, 0.5) * 180) / Math.PI)}°`
      live.clock.textContent = lisbon.format(new Date())
    }

    const tick = (now) => {
      const elapsed = before ? (now - before) / 1000 : 1 / 60
      const dt = Math.min(0.05, elapsed)
      const target = read()
      s ??= target
      const last = s
      s = calm.matches || Math.abs(target - s) < 0.0002 ? target : s + (target - s) * (1 - Math.exp(-dt * 6))
      if (wall || main.classList.contains('no-webgl')) intro = calm.matches ? 1 : clamp(intro + dt / INTRO)
      step(hole, dt)
      speed += ((calm.matches ? 0 : (s - last) / dt) - speed) * (1 - Math.exp(-dt * 10))
      sound.scroll(Math.abs(s - last))
      sound.pull(hole.pull)
      const color = shade(background(s), hole)
      paint(color)
      const settling = wall?.render(s - 0.56 * (1 - ease(intro)), dt, hole, color, speed)
      // acima de um quarto de segundo é o separador escondido, não a máquina lenta
      if (before && intro === 1 && elapsed < 0.25) wall?.pace(elapsed)
      const busy = s !== target || settling || active(hole) || (wall && intro < 1)
      before = busy ? now : 0
      id = busy ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      id ||= requestAnimationFrame(tick)
    }
    const measure = () => {
      main.style.setProperty('--name-end', wall.nameEnd().toFixed(4))
      live.count.textContent = live.total.textContent = wall.count().toLocaleString('pt-PT')
    }
    const resize = () => {
      wall?.resize()
      if (wall) measure()
      wake()
    }
    const point = (e) => {
      if (e.pointerType !== 'mouse' || calm.matches) return
      wall?.point(e.clientX, e.clientY)
      wake()
    }
    const leave = () => {
      wall?.leave()
      wake()
    }
    const down = (e) => {
      if (calm.matches || !wall || e.button || e.target.closest('a, button, pre')) return
      // no telemóvel o dedo faz de rato, mas só enquanto toca
      if (e.pointerType !== 'mouse') {
        wall.point(e.clientX, e.clientY)
        setTimeout(leave, 220)
      }
      const { clientX, clientY } = e
      holding = setTimeout(() => {
        holding = 0
        hold(hole, clientX, clientY)
        wake()
      }, 200)
      wake()
    }
    // largar depressa dá uma onda; depois de segurar, a explosão. Se o dedo começou a fazer scroll, nada.
    const up = (e) => {
      if (holding) {
        clearTimeout(holding)
        holding = 0
        if (e.type === 'pointerup' && current !== board) sound.blast(blast(hole, 0.3, e.clientX, e.clientY))
      } else if (hole.held) sound.blast(release(hole))
      wake()
    }
    const toggle = () => {
      const on = sound.toggle()
      button.setAttribute('aria-pressed', on)
      button.textContent = on ? 'Desligar som' : 'Ligar som'
    }
    const show = () => {
      const word = WORDS[game.word]
      live.done.textContent = word.slice(0, game.letter)
      live.rest.textContent = word.slice(game.letter)
      live.score.textContent = score(game)
    }
    show()
    const type = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length !== 1) return
      if (current === board) {
        // o espaço faria a página descer a meio do jogo
        if (e.key === ' ') e.preventDefault()
        else game = play(game, e.key, performance.now())
        show()
      }
      if (!calm.matches) wall?.press(e.key)
      if (e.key !== ' ') sound.key(e.key)
      wake()
    }
    const minute = setInterval(wake, 15000)
    const plain = () => {
      main.classList.add('no-webgl')
      intro = 1
      wake()
    }

    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', point, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', up)
    button.addEventListener('click', toggle)
    window.addEventListener('keydown', type)
    document.documentElement.addEventListener('pointerleave', leave)
    calm.addEventListener('change', wake)
    wake()

    // a letra tem de estar carregada antes de ser gravada nas teclas
    Promise.all([import('./wall/engine.js'), document.fonts.load('650 92px "Archivo Variable"')])
      .then(([{ createWall }]) => {
        if (gone) return
        wall = createWall(canvas.current)
        measure()
        wake()
      })
      .catch((error) => {
        if (gone) return
        console.error('Sem 3D neste browser:', error)
        plain()
      })

    return () => {
      gone = true
      cancelAnimationFrame(id)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', point)
      clearTimeout(holding)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', up)
      button.removeEventListener('click', toggle)
      sound.close()
      window.removeEventListener('keydown', type)
      clearInterval(minute)
      document.documentElement.removeEventListener('pointerleave', leave)
      calm.removeEventListener('change', wake)
      wall?.dispose()
    }
  }, [root, canvas])
}
