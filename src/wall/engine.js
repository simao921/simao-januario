import {
  AmbientLight, CubicInterpolant, DirectionalLight, DynamicDrawUsage, Fog, InstancedBufferAttribute, InstancedMesh,
  Mesh, MeshStandardMaterial, NoToneMapping, PlaneGeometry, ShaderMaterial, PerspectiveCamera, PMREMGenerator, PointLight, Raycaster, Scene, Vector2,
  Vector3, WebGLRenderer, PCFShadowMap,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DEPTH, build } from './formations.js'
import { code, legends } from './legends.js'
import { virar } from './virar.js'
import { active, force } from '../hole.js'
import { clamp, ease, ramp, travel } from '../motion.js'

const FOV = 35
const HALF = Math.tan((FOV * Math.PI) / 360)
const THICK = 0.55

// Percurso da câmara: [s, posição, alvo, fim do nevoeiro, sombra]
function route(w, aspect) {
  const fit = (width, height) => Math.max(width / aspect, height) / 2 / HALF
  const P = w.portrait
  const wall = fit(w.width, 0)
  const map = P ? fit(w.map.w * 1.5, w.map.h * 2) : fit(w.map.w * 2.4, w.map.h * 1.3)
  const { web, cube, helix, loop, house, floor, city, keyboard, end } = DEPTH
  const near = P ? fit(7, 0) : fit(15, 0)
  const nearX = P ? w.spot.x : w.spot.x - 3
  const nearY = P ? w.spot.y - 3.4 : w.spot.y
  const dWeb = P ? fit(26, 0) : fit(56, 24)
  const dCube = P ? fit(23, 42) : fit(52, 27)
  const dHelix = P ? fit(16, 68) : fit(54, 42)
  const dLoop = P ? fit(23, 46) : fit(60, 26)
  const dCity = P ? fit(27, 50) : fit(62, 32)
  const dHouse = P ? fit(22, 34) : fit(52, 26)
  const dKeys = P ? fit(38, 0) : fit(78, 34)
  const keys = [
    [-1, [0, -6, wall * 1.1], [0, 0, 0], 500, 1],
    [0, [0, 0, wall], [0, 0, 0], 500, 1],
    [0.42, [P ? -2 : -4, -3, wall * 0.96], [0, 0, 0], 500, 1],
    [0.75, [0, -6, wall * 0.9], [0, 0, 0], 500, 1],
    [1.05, [P ? 1 : 4, -2, wall * 0.96], [0, 0, 0], 500, 1],
    [1.42, [0, 0, wall * 0.96], [0, 0, 0], 500, 1],
    [2, [P ? -22 : -34, -16, map * (P ? 0.88 : 0.76)], [0, P ? 0 : -1, 0], 500, 1],
    [2.42, [P ? -15 : -24, -22, map * (P ? 0.88 : 0.75)], [0, P ? 0 : -2, 0], 500, 1],
    [2.75, [8, -2, map * 0.8], [0, 0, 0], 220, 0.5],
    [3, [0, 0, 30], [0, 0, 0], 48, 0],
    [3.42, [0, 0, -14], [0, 0, -44], 48, 0],
    [3.7, [0, 0, -40], [0, 0, -80], 160, 0.6],
    [4, [P ? -7 : -12, -4, web + dWeb], [0, 0, web], 500, 1],
    [4.42, [P ? -1 : -2, 0, web + dWeb * 0.96], [0, 0, web], 500, 1],
    [5, [P ? -24 : -30, P ? 18 : 13, cube + dCube * 0.84], [0, 0, cube], 500, 1],
    [5.42, [P ? -18 : -22, P ? 20 : 15, cube + dCube * 0.83], [0, 0, cube], 500, 1],
    [6, [-6, -4, helix + dHelix], [0, 0, helix], 500, 1],
    [6.42, [2, 2, helix + dHelix * 0.98], [0, 0, helix], 500, 1],
    [7, [P ? -6 : -12, 6, loop + dLoop], [0, 0, loop], 500, 1],
    [7.42, [P ? -1 : -2, 1, loop + dLoop * 0.98], [0, 0, loop], 500, 1],
    [8, [P ? -13 : -22, P ? 13 : 9, house + dHouse], [0, 0, house], 500, 1],
    [8.42, [P ? -6 : -8, P ? 11 : 7, house + dHouse * 0.97], [0, 0, house], 500, 1],
    [9, [0, 3, floor + 44], [0, -1, floor], 105, 0.9],
    [9.42, [0, 1.5, floor + 24], [0, -1, floor - 20], 105, 0.9],
    [10, [P ? -14 : -22, P ? 26 : 24, city + dCity * 0.86], [0, 0, city], 500, 1],
    [10.42, [P ? -5 : -8, P ? 24 : 21, city + dCity * 0.85], [0, 0, city], 500, 1],
    [11, [P ? 0 : -8, P ? -14 : -19, keyboard + dKeys * 0.93], [0, 0, keyboard], 500, 1],
    [11.42, [P ? 0 : -3, P ? -12 : -15, keyboard + dKeys * 0.93], [0, 0, keyboard], 500, 1],
    [11.9, [0, -4, end + wall * 0.8], [0, 0, end], 500, 1],
    [12.3, [nearX + 1, nearY - 1.5, end + near * 1.06], [nearX, nearY, end], 500, 1],
    [12.46, [nearX, nearY - 0.6, end + near], [nearX, nearY, end], 500, 1],
  ]
  return new CubicInterpolant(
    keys.map((k) => k[0]),
    keys.flatMap(([, p, l, fog, shadow]) => [...p, ...l, fog, shadow]),
    8,
  )
}

// Tecla: mais estreita em cima e com o topo ligeiramente côncavo
function keycap() {
  const shape = new RoundedBoxGeometry(0.975, 0.975, THICK, 1, 0.06)
  const { position, normal, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const taper = 1 - 0.15 * (position.getZ(i) / THICK + 0.5)
    uv.setXY(i, x / 0.975 + 0.5, y / 0.975 + 0.5)
    position.setXY(i, x * taper, y * taper)
    if (normal.getZ(i) > 0.99) {
      const dish = new Vector3(-x * 0.34, -y * 0.34, 1).normalize()
      normal.setXYZ(i, dish.x, dish.y, dish.z)
    }
  }
  // vértices partilhados: a placa gráfica trabalha três vezes menos por tecla
  return mergeVertices(shape)
}

function plastic(map) {
  const material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLegends = { value: map }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aTint; attribute vec2 aFace; attribute float aWide;
        varying vec3 vTint; varying vec2 vTile; varying vec2 vFace; varying float vTop;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTint = aTint; vFace = aFace; vTop = normal.z;
        vTile = vec2(uv.x * aWide, uv.y);`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uLegends;
        varying vec3 vTint; varying vec2 vTile; varying vec2 vFace; varying float vTop;`)
      .replace('#include <color_fragment>', `
        // letra gravada no canto de cima à esquerda, como numa tecla a sério
        vec2 spot = clamp((vTile - vec2(0.15, 0.40)) / 0.46, 0.0, 1.0);
        float glyph = floor(vFace.x + 0.5);
        vec2 cell = vec2(mod(glyph, 8.0), 7.0 - floor(glyph / 8.0));
        float ink = texture2D(uLegends, (cell + spot) / 8.0).r * vFace.y * step(0.5, vTop);
        float light = dot(vTint, vec3(0.3, 0.6, 0.1));
        vec3 letter = light > 0.2 ? vec3(0.02) : vec3(0.85, 0.83, 0.78);
        vec3 top = mix(vTint, letter, ink);
        diffuseColor.rgb = mix(vTint * 0.6, top, smoothstep(0.35, 0.8, vTop));`)
  }
  return material
}

// Disco preto com um anel de luz à volta, sempre virado para a câmara
const halo = () =>
  new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uPull: { value: 0 }, uClock: { value: 0 } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uPull; uniform float uClock; varying vec2 vAt;
        void main() {
          float r = length(vAt);
          float a = atan(vAt.y, vAt.x);
          float hole = 0.3;
          float flow = 0.75 + 0.25 * sin(a * 3.0 - uClock * 5.0 + r * 16.0);
          float ring = exp(-abs(r - hole * 1.08) * 42.0) * 1.5 + exp(-max(r - hole, 0.0) * 7.0) * 0.6 * flow;
          float inside = 1.0 - smoothstep(hole - 0.012, hole, r);
          vec3 light = mix(vec3(1.0, 0.33, 0.1), vec3(1.0, 0.93, 0.8), clamp(ring - 0.45, 0.0, 1.0));
          float fade = 1.0 - smoothstep(0.7, 1.0, r);
          gl_FragColor = vec4(light * (1.0 - inside), max(inside, clamp(ring, 0.0, 1.0) * fade) * smoothstep(0.0, 0.25, uPull));
        }`,
    }),
  )

export function createWall(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NoToneMapping // o fundo da página e o nevoeiro têm de ter a mesma cor
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.fog = new Fog(0xffffff, 8, 500)
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.03).texture
  scene.environmentIntensity = 0.42
  scene.environmentRotation.y = 2.2 // tira o candeeiro do reflexo que caía em cima do nome
  room.dispose()
  pmrem.dispose()

  const camera = new PerspectiveCamera(FOV, 1, 0.5, 400)
  const sun = new DirectionalLight(0xfff6e6, 2.5)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 170 })
  sun.shadow.normalBias = 0.04
  sun.shadow.bias = -0.0004
  const lamp = new PointLight(0xffffff, 0, 60, 1.4)
  const ember = new PointLight(0xff6a2a, 0, 0, 2)
  const eye = halo()
  eye.visible = false
  // centro do buraco e eixos do ecrã, para o disco girar de frente para quem vê
  const core = new Vector3()
  const right = new Vector3()
  const up = new Vector3()
  const back = new Vector3()
  scene.add(ember, eye, sun, sun.target, new AmbientLight(0xe6ecff, 1.15), lamp)

  const map = legends()
  const material = plastic(map)
  const geometry = keycap()
  let world, mesh, path, tint, face, wide, aspect, width
  let drawn = null
  let pending = 0 // próxima forma por calcular
  let quality = Math.min(window.devicePixelRatio, 1.35)
  let slow = 0
  let shadows = true
  let turn = 0

  // letras carregadas no teclado do visitante: código da letra e força, que se vai perdendo
  const pressed = new Map()

  // rato: levanta as teclas por onde passa
  const ray = new Raycaster()
  const mouse = new Vector2()
  const touch = { x: 0, y: 0, power: 0, wanted: 0 }
  const hit = new Vector3()

  function rebuild() {
    mesh?.dispose()
    if (mesh) scene.remove(mesh)
    world = build(aspect)
    const shape = geometry.clone()
    tint = new InstancedBufferAttribute(new Float32Array(world.n * 3), 3).setUsage(DynamicDrawUsage)
    face = new InstancedBufferAttribute(new Float32Array(world.n * 2), 2).setUsage(DynamicDrawUsage)
    wide = new InstancedBufferAttribute(new Float32Array(world.n), 1).setUsage(DynamicDrawUsage)
    shape.setAttribute('aTint', tint)
    shape.setAttribute('aFace', face)
    shape.setAttribute('aWide', wide)
    mesh?.geometry.dispose()
    mesh = new InstancedMesh(shape, material, world.n)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    scene.add(mesh)
    path = route(world, aspect)
    pending = 0
  }

  function resize() {
    const next = canvas.clientWidth / canvas.clientHeight
    renderer.setPixelRatio(quality)
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    camera.aspect = next
    camera.updateProjectionMatrix()
    // a barra do telemóvel muda só a altura: não vale a pena refazer a parede por isso
    if (!world || width !== canvas.clientWidth || Math.abs(next / aspect - 1) > 0.2) {
      aspect = next
      width = canvas.clientWidth
      // no telemóvel não há sombras: desenhá-las obriga a passar duas vezes por todas as teclas
      sun.castShadow = shadows && width >= 700
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.mapSize.set(1024, 1024)
      rebuild()
    }
    drawn = null
    turn = 0
  }

  function arrange(s, hole, unit) {
    const { from, t } = travel(s)
    const a = world.forms[from + 1]
    const b = world.forms[Math.min(world.forms.length - 1, from + 2)]
    const out = mesh.instanceMatrix.array
    const nearest = t < 0.5 ? a : b
    const flat = nearest.plane !== null
    const power = flat ? touch.power : 0
    const typing = flat && pressed.size > 0
    // o telhado aterra já dentro da cena
    const landing = 1 - ease(ramp(s, 8, 8.3))
    const roofing = landing > 0 && s > 7

    const swallowing = hole.pull > 0.002
    const push3 = force(hole)
    const exploding = push3 > 0.002
    // uma onda pequena só mexe perto do toque; a explosão a sério leva tudo
    const local = hole.strength < 0.45 ? 2.2 : 0

    for (let i = 0; i < world.n; i++) {
      const i3 = i * 3
      const i4 = i * 4
      const half = virar(t, b.delay[i])
      const e = half / (2 * Math.PI)
      const arc = Math.sin(half / 2) * b.lift
      let x = a.p[i3] + (b.p[i3] - a.p[i3]) * e
      let y = a.p[i3 + 1] + (b.p[i3 + 1] - a.p[i3 + 1]) * e
      let z = a.p[i3 + 2] + (b.p[i3 + 2] - a.p[i3 + 2]) * e + arc
      if (roofing && i < world.roof) y += landing * (from === 8 ? 1 : e) * (9 + ((i * 0.618) % 1) * 7)
      let size = a.size[i] + (b.size[i] - a.size[i]) * e

      let angle = half + ((i * 0.618) % 1 - 0.5) * 0.03
      if (power > 0.001) {
        const reach = nearest.sink ? 4 : 9
        const near = Math.exp(-((x - touch.x) ** 2 + (y - touch.y) ** 2) / reach) * power
        z += near * (nearest.sink ? (nearest.p[i3 + 2] === nearest.plane ? -0.7 : 0) : 1.3)
        if (!nearest.sink) angle += near * 0.5
      }
      if (typing) {
        const push = pressed.get(nearest.face[i * 2])
        if (push) z -= push * 0.45 * size
      }

      if (swallowing) {
        const dx = x - core.x
        const dy = y - core.y
        const dz = z - core.z
        const far = Math.min(1, Math.hypot(dx, dy, dz) / (unit * 2.4))
        const k = ease(clamp(hole.pull * 2 - far))
        const lane = (i * 0.754877) % 1
        const radius = unit * (0.24 + lane * lane * 0.85)
        const turn = i * 2.399963 + (hole.clock * 1.5) / (0.3 + lane) + k * 3
        const c = Math.cos(turn) * radius
        const d = Math.sin(turn) * radius
        // disco inclinado: quase de perfil, passa à frente e atrás do buraco
        x += (core.x + right.x * c + up.x * d * 0.3 + back.x * d * 0.95 - x) * k
        y += (core.y + right.y * c + up.y * d * 0.3 + back.y * d * 0.95 - y) * k
        z += (core.z + right.z * c + up.z * d * 0.3 + back.z * d * 0.95 - z) * k
        angle += k * turn
        size += (Math.min(size, unit * 0.035) - size) * k
      }
      if (exploding) {
        const dx = x - core.x
        const dy = y - core.y
        const dz = z - core.z
        const far = Math.hypot(dx, dy, dz) + 0.001
        const wild = (i * 0.569841) % 1
        const kick = push3 * unit * (0.5 + wild * 1.3) * Math.exp((-local * far) / unit)
        x += (dx / far + Math.sin(i * 12.9) * 0.45) * kick
        y += (dy / far + Math.sin(i * 78.2) * 0.45) * kick
        z += (dz / far + Math.sin(i * 37.7) * 0.6) * kick
        angle += (kick / unit) * (5 + wild * 12)
      }
      const depth = (a.depth[i] + (b.depth[i] - a.depth[i]) * e) * size

      // orientação: mistura das duas formações e depois a volta sobre o eixo x da tecla
      const sign = a.q[i4] * b.q[i4] + a.q[i4 + 1] * b.q[i4 + 1] + a.q[i4 + 2] * b.q[i4 + 2] + a.q[i4 + 3] * b.q[i4 + 3] < 0 ? -1 : 1
      let qx = a.q[i4] + (b.q[i4] * sign - a.q[i4]) * e
      let qy = a.q[i4 + 1] + (b.q[i4 + 1] * sign - a.q[i4 + 1]) * e
      let qz = a.q[i4 + 2] + (b.q[i4 + 2] * sign - a.q[i4 + 2]) * e
      let qw = a.q[i4 + 3] + (b.q[i4 + 3] * sign - a.q[i4 + 3]) * e
      const length = Math.hypot(qx, qy, qz, qw) || 1
      qx /= length; qy /= length; qz /= length; qw /= length
      const sin = Math.sin(angle / 2)
      const cos = Math.cos(angle / 2)
      const rx = qx * cos + qw * sin
      const ry = qy * cos + qz * sin
      const rz = qz * cos - qy * sin
      const rw = qw * cos - qx * sin

      const o = i * 16
      const across = (a.wide[i] + (b.wide[i] - a.wide[i]) * e) * size
      out[o] = (1 - 2 * (ry * ry + rz * rz)) * across
      out[o + 1] = 2 * (rx * ry + rz * rw) * across
      out[o + 2] = 2 * (rx * rz - ry * rw) * across
      out[o + 4] = 2 * (rx * ry - rz * rw) * size
      out[o + 5] = (1 - 2 * (rx * rx + rz * rz)) * size
      out[o + 6] = 2 * (ry * rz + rx * rw) * size
      out[o + 8] = 2 * (rx * rz + ry * rw) * depth
      out[o + 9] = 2 * (ry * rz - rx * rw) * depth
      out[o + 10] = (1 - 2 * (rx * rx + ry * ry)) * depth
      out[o + 12] = x
      out[o + 13] = y
      out[o + 14] = z
      out[o + 15] = 1

      // a cor e a letra trocam quando a tecla está de costas
      const look = e < 0.5 ? a : b
      tint.array[i3] = look.tint[i3]
      tint.array[i3 + 1] = look.tint[i3 + 1]
      tint.array[i3 + 2] = look.tint[i3 + 2]
      face.array[i * 2] = look.face[i * 2]
      face.array[i * 2 + 1] = look.face[i * 2 + 1]
      wide.array[i] = look.wide[i]
    }
    mesh.instanceMatrix.needsUpdate = tint.needsUpdate = face.needsUpdate = wide.needsUpdate = true

  }

  resize()

  return {
    // calcula uma forma por chamada, nos tempos mortos; devolve false quando estão todas prontas
    prepare() {
      return pending < world.forms.length && Boolean(world.forms[pending++])
    },
    nameEnd: () => world.nameEnd,
    count: () => world.n,
    resize,
    point(x, y) {
      mouse.set((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2)
      touch.wanted = 1
    },
    // carrega em todas as teclas com esta letra
    press(char) {
      const upper = char.toUpperCase()
      // Ã e É carregam em A e E; o Ç tem tecla própria
      const glyph = code(upper) || code(upper.normalize('NFD')[0])
      if (glyph) pressed.set(glyph, 1)
    },
    leave() {
      touch.wanted = 0
    },
    // quando a máquina não acompanha (dt em segundos), tira primeiro as sombras e depois baixa a resolução
    pace(dt) {
      slow = dt > 0.022 ? slow + 1 : Math.max(0, slow - 1)
      if (slow < 12) return
      slow = 0
      if (sun.castShadow) {
        shadows = sun.castShadow = false
        drawn = null
        return
      }
      if (quality <= 1) return
      quality = Math.max(1, quality - 0.25)
      resize()
    },
    // desenha a posição s com o fundo `color`; devolve true enquanto o rato ou o buraco ainda mexem
    render(s, dt, hole, color) {
      const v = path.evaluate(s)
      camera.position.set(v[0], v[1], v[2])
      camera.lookAt(v[3], v[4], v[5])
      const { from, t } = travel(s)
      const nearest = world.forms[Math.min(world.forms.length - 1, from + (t < 0.5 ? 1 : 2))]
      // em ecrã alto o túnel só se vê com uma lente mais aberta
      const lens = FOV + (world.portrait ? 24 * (1 - clamp(v[7])) : 0)
      const shake = force(hole) * 0.05
      if (shake > 0.0001) {
        camera.rotateX(Math.sin(hole.since * 71) * shake)
        camera.rotateY(Math.sin(hole.since * 57) * shake)
      }
      if (camera.fov !== lens) {
        camera.fov = lens
        camera.updateProjectionMatrix()
      }
      camera.updateMatrixWorld()

      ray.setFromCamera(mouse, camera)
      const plane = nearest.plane ?? 0
      const k = (plane - ray.ray.origin.z) / ray.ray.direction.z
      hit.copy(ray.ray.direction).multiplyScalar(k).add(ray.ray.origin)
      const follow = 1 - Math.exp(-dt * 9)
      const gap = Math.abs(hit.x - touch.x) + Math.abs(hit.y - touch.y) + Math.abs(touch.wanted - touch.power) * 4
      const settling = touch.wanted + touch.power > 0.002 && gap > 0.02
      if (settling) {
        touch.x += (hit.x - touch.x) * follow
        touch.y += (hit.y - touch.y) * follow
        touch.power += (touch.wanted - touch.power) * follow
      }
      const typing = pressed.size > 0
      const warped = active(hole)
      // o último fotograma depois de tudo parar volta a pôr a câmara direita
      if (drawn === s && !settling && !typing && !warped) return false
      drawn = warped ? null : s

      const reach = Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.85
      const unit = reach * Math.tan((lens * Math.PI) / 360)
      if (warped) {
        const px = (hole.x / canvas.clientWidth) * 2 - 1
        const py = 1 - (hole.y / canvas.clientHeight) * 2
        camera.matrixWorld.extractBasis(right, up, back)
        core.copy(camera.position).addScaledVector(back, -reach).addScaledVector(right, px * unit * camera.aspect).addScaledVector(up, py * unit)
      }
      const span = unit * Math.min(1, camera.aspect * 1.5)
      eye.visible = warped && hole.pull > 0.01
      eye.position.copy(core)
      eye.quaternion.copy(camera.quaternion)
      eye.scale.setScalar(span * 0.62 * ease(clamp(hole.pull * 1.4)) + 0.001)
      eye.material.uniforms.uPull.value = hole.pull
      eye.material.uniforms.uClock.value = hole.clock
      ember.position.copy(core)
      ember.intensity = (hole.pull * 1.2 + force(hole) * 3) * span * span

      arrange(s, hole, span)
      for (const [glyph, push] of pressed) push < 0.02 ? pressed.delete(glyph) : pressed.set(glyph, push * Math.exp(-dt * 7))
      scene.fog.color.set(`rgb(${color.join(',')})`)
      scene.fog.far = v[6]
      scene.fog.near = v[6] * 0.12
      sun.shadow.intensity = clamp(v[7]) * 0.55
      // as sombras refazem-se fotograma sim, fotograma não: custa metade e não se nota
      sun.shadow.autoUpdate = false
      sun.shadow.needsUpdate = v[7] > 0.01 && turn++ % 2 === 0
      lamp.intensity = 26 * (1 - clamp(v[7]))
      lamp.position.copy(camera.position)
      sun.target.position.set(v[3], v[4], v[5])
      sun.position.set(v[3] - 48, v[4] + 58, v[5] + 52)
      renderer.render(scene, camera)
      return settling || typing || warped
    },
    dispose() {
      mesh.geometry.dispose()
      mesh.dispose()
      geometry.dispose()
      material.dispose()
      map.dispose()
      eye.geometry.dispose()
      eye.material.dispose()
      scene.environment.dispose()
      sun.dispose()
      renderer.dispose()
    },
  }
}
