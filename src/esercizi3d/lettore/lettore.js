// Il lettore: un esercizio alla volta, in una tela. Adattato da web/src/player/index.ts della raccolta (vedi README) a three 0.160.
// Cambia rispetto all'originale: i file li dà chi lo usa (`prendi`), la tela riempie la pagina e il corpo sta nello spazio lasciato
// libero dalle scritte (`margini`), toccando un muscolo la camera va a guardarlo, a pagina nascosta si ferma, chiudendo libera tutto.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Library } from './asset.js'
import { paintMuscles, paintSpot } from './paint.js'
import { Skin } from './skin.js'

const FOV = 6
const STEEL = [0xd4dcde, 0xbac1c2]
const ease = (t) => t * t * (3 - 2 * t)
const VISTE = { davanti: [0, 0.14, 1], lato: [1, 0.14, 0.02], dietro: [0, 0.14, -1] }

export class Lettore {
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  paint = { tint: { value: new THREE.Color() }, gain: { value: 0 }, most: { value: 0 } }
  loaded = null
  request = null
  raf = 0
  last = 0
  clock = 0
  running = true
  weights = { good: 1 }
  change = null
  move = null
  home = null
  opacity = []
  muscle = 0
  mistake = null
  wrong = false
  speed = 1
  spazio = { su: 0, giu: 0 }

  /** `prendi(percorso, signal)` dà i byte di un file; `calmo` = riduzione del movimento. Se WebGL non parte, lancia un errore. */
  constructor(canvas, { prendi, colori, calmo = false, onFrame, onMuscolo }) {
    this.canvas = canvas
    this.colori = colori
    this.calmo = calmo
    this.onFrame = onFrame
    this.onMuscolo = onMuscolo
    this.running = !calmo
    this.library = new Library(prendi)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c3cf, 1.5))
    for (const [strength, ...at] of [[2.1, -2.5, 5, 3.5], [0.9, 2, 2, -3], [0.5, 1, 0, 2]]) {
      const light = new THREE.DirectionalLight(0xffffff, strength)
      light.position.set(...at)
      this.scene.add(light)
    }
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enablePan = false
    this.controls.rotateSpeed = 0.8
    this.controls.maxPolarAngle = 0.54 * Math.PI // mai da sotto il pavimento
    this.controls.addEventListener('start', () => (this.move = null))
    this.controls.addEventListener('change', () => this.wake())
    this.size = new ResizeObserver(() => this.resize())
    this.size.observe(canvas)
    let down = [0, 0]
    const giu = (e) => (down = [e.clientX, e.clientY])
    const su = (e) => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) this.pick(e) }
    canvas.addEventListener('pointerdown', giu)
    canvas.addEventListener('pointerup', su)
    // App nascosta: niente fotogrammi. Tornando si riparte da dov'era.
    this.vista = () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; this.last = 0 } else this.wake() }
    document.addEventListener('visibilitychange', this.vista)
    // iOS può togliere il contesto grafico in secondo piano: three lo ricrea, qui si ridisegna
    canvas.addEventListener('webglcontextrestored', () => this.wake())
  }

  get frame() {
    return Math.floor(this.clock)
  }

  get frames() {
    return this.loaded?.skin.frames ?? 0
  }

  get fps() {
    return this.loaded?.skin.clip.header.fps ?? 30
  }

  /** `opacity`: quanto lavora ogni muscolo, da 0 a 1, nell'ordine del file. */
  async load(id, sex, opacity = []) {
    this.request?.abort()
    const request = (this.request = new AbortController())
    const clip = await this.library.clip(id, sex, request.signal)
    const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header
    const [bones, moving, fixed, texture, ...machine] = await Promise.all([
      this.library.rig(rig),
      prop ? this.library.equipment(prop) : null,
      stationary ? this.library.equipment(stationary) : null,
      this.texture(sex),
      ...[...pieces.map(([name]) => name), ...rigid].map((name) => this.library.equipment(name)),
    ])
    if (request.signal.aborted) { texture.dispose(); return false }
    const skin = new Skin(clip, bones)
    this.clear()

    const group = new THREE.Group()
    const body = new THREE.BufferGeometry()
    const count = skin.weld.length
    for (const [name, size] of [['position', 3], ['normal', 3], ['paint', 1]]) {
      body.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size))
    }
    body.setAttribute('uv', new THREE.BufferAttribute(bones.array('uv', Uint16Array), 2, true))
    body.setIndex(new THREE.BufferAttribute(skin.indices, 1))
    const figure = new THREE.Mesh(body, this.skinMaterial(texture))
    figure.frustumCulled = false
    group.add(figure)

    if (fixed) group.add(equipment(fixed))
    const props = []
    if (moving) {
      const mesh = equipment(moving)
      const joints = skin.propJoints.length ? skin.propJoints : [null]
      joints.forEach((joint, i) => props.push([joint, i ? mesh.clone() : mesh]))
      group.add(...props.map(([, object]) => object))
    }
    const parts = []
    for (const part of clip.header.parts ?? []) {
      const mesh = primitive(part)
      group.add(mesh)
      if (part.length === 4) parts.push(mesh)
      else stretch(mesh, part, 4)
    }
    machine.forEach((asset, i) => {
      const mesh = equipment(asset)
      if (i < pieces.length) place(mesh, pieces[i].slice(1), 0)
      group.add(mesh)
    })
    const turning = rigid.length ? group.children.slice(-rigid.length) : []
    if (clip.header.shadows) group.add(floor(clip.header.shadows))
    this.scene.add(group)
    this.loaded = { skin, group, body, props, parts, rigid: turning }

    this.clock = 0
    this.last = 0
    this.weights = { good: 1 }
    this.change = this.move = this.mistake = null
    this.wrong = false
    this.muscle = 0
    this.opacity = opacity.map((o) => 0.8 * o)
    this.resize()
    this.home = this.intera()
    this.controls.minDistance = this.home.distance * 0.25
    this.controls.maxDistance = this.home.distance * 1.3
    // arriva girando un poco: si capisce subito che è in 3D e che si può girare
    const da = { ...this.home, from: this.home.from.clone().applyAxisAngle(up, this.calmo ? 0 : 0.9) }
    this.look(da)
    this.go(this.home, 1.3)
    this.draw()
    this.repaint()
    this.wake()
    return true
  }

  play() {
    this.running = true
    this.wake()
  }

  pause() {
    this.running = false
    this.wake()
  }

  seek(frame) {
    if (!this.frames) return
    this.clock = ((Math.round(frame) % this.frames) + this.frames) % this.frames
    this.draw()
    this.wake()
  }

  /** Un muscolo solo (da 1), visto da vicino e dal suo lato; 0 = tutti. */
  select(muscle, guarda = true) {
    this.muscle = muscle
    this.repaint()
    if (guarda && this.loaded) this.go(muscle ? this.closeUp(muscle) : this.home)
    this.wake()
  }

  /** Il corpo intero, da un lato: 'davanti', 'lato', 'dietro' o, senza nome, com'era all'inizio. */
  gira(nome) {
    if (!this.loaded) return
    this.go(VISTE[nome] ? this.whole(VISTE[nome]) : this.home)
    this.wake()
  }

  /** Passa a un errore e ne segna il punto. `wrong`: l'errore, o come si fa bene nello stesso punto. */
  compare(mistake, wrong = true) {
    if (!this.loaded) return
    const place = mistake?.id !== this.mistake?.id
    this.mistake = mistake
    this.wrong = Boolean(mistake) && wrong
    if (mistake) this.muscle = 0
    const to = this.wrong ? mistake.id : 'good'
    if (this.calmo) {
      this.change = null
      this.weights = { [to]: 1 }
      this.draw()
    } else if (this.weights[to] !== 1) {
      this.change = { from: { ...this.weights }, to, time: 0 }
    } else {
      this.change = null
    }
    if (place) {
      const guide = mistake && this.loaded.skin.clip.header.guides?.[mistake.id]
      this.go(guide ? this.view(guide) : this.home)
    }
    this.repaint()
    this.wake()
  }

  /** Quanto spazio (in punti) prendono le scritte sopra e i comandi sotto: il corpo sta in mezzo. */
  margini(su, giu) {
    this.spazio = { su, giu }
    this.resize()
  }

  /** Libera tutto: fotogrammi, ascolti, memoria e contesto grafico. Dopo, la tela non si può riusare. */
  dispose() {
    this.request?.abort()
    cancelAnimationFrame(this.raf)
    this.finito = true
    document.removeEventListener('visibilitychange', this.vista)
    this.size.disconnect()
    this.controls.dispose()
    this.clear()
    this.library.shared.clear()
    this.renderer.renderLists.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  clear() {
    if (!this.loaded) return
    this.scene.remove(this.loaded.group)
    this.loaded.group.traverse((object) => {
      if (!object.isMesh) return
      object.geometry.dispose()
      for (const material of [object.material].flat()) {
        material.map?.dispose()
        material.dispose()
      }
    })
    this.loaded = null
  }

  async texture(sex) {
    const foto = await createImageBitmap(new Blob([await this.library.skin(sex)], { type: 'image/jpeg' }))
    const texture = new THREE.Texture(foto)
    texture.colorSpace = THREE.SRGBColorSpace
    // The rigs count v from the top of the picture.
    texture.flipY = false
    texture.anisotropy = 4
    texture.needsUpdate = true
    texture.addEventListener('dispose', () => foto.close())
    return texture
  }

  skinMaterial(map) {
    const material = new THREE.MeshStandardMaterial({ map, color: 0xcad5e1, roughness: 0.6, side: THREE.DoubleSide })
    material.onBeforeCompile = (shader) => {
      for (const [name, uniform] of Object.entries(this.paint)) shader.uniforms['paint_' + name] = uniform
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float paint;\nvarying float vPaint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = paint;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPaint;\nuniform vec3 paint_tint;\nuniform float paint_gain, paint_most;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float mark = smoothstep(0.0, 1.0, clamp(vPaint * paint_gain, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, paint_tint, paint_most * mark);`,
        )
    }
    return material
  }

  repaint() {
    if (!this.loaded) return
    const { skin, body } = this.loaded
    const radius = this.mistake && skin.clip.header.guides?.[this.mistake.id]?.radius
    const spot = this.mistake && radius ? paintSpot(skin, this.mistake.region, radius) : null
    const weights = spot ?? paintMuscles(skin, this.opacity, this.muscle)
    const { tint, gain, most } = this.paint
    tint.value.set(spot ? (this.wrong ? this.colori.errore : this.colori.giusto) : this.colori.muscolo)
    most.value = 0.95
    gain.value = 1.2
    const paint = body.getAttribute('paint')
    skin.weld.forEach((id, i) => paint.setX(i, weights[id]))
    paint.needsUpdate = true
  }

  draw() {
    if (!this.loaded) return
    const { skin, body, props, parts, rigid } = this.loaded
    skin.pose(this.frame, this.weights)
    const position = body.getAttribute('position').array
    const normal = body.getAttribute('normal').array
    for (let i = 0; i < skin.weld.length; i++) {
      const k = 3 * skin.weld[i]
      for (let c = 0; c < 3; c++) {
        position[3 * i + c] = skin.points[k + c]
        normal[3 * i + c] = skin.normals[k + c]
      }
    }
    body.getAttribute('position').needsUpdate = true
    body.getAttribute('normal').needsUpdate = true
    for (const [joint, object] of props) {
      if (joint === null) object.position.copy(skin.bar)
      else skin.hold(joint, object.position, object.quaternion)
    }
    parts.forEach((part, i) => stretch(part, skin.ends, 6 * i))
    rigid.forEach((part, i) => place(part, skin.places, 7 * i))
    this.onFrame?.(this.frame)
  }

  wake() {
    if (this.finito || document.hidden) return
    this.raf ||= requestAnimationFrame((time) => this.tick(time))
  }

  tick(time) {
    this.raf = 0
    // A tab in the background must not jump ahead when it comes back.
    const dt = Math.min(1 / 12, this.last ? (time - this.last) / 1000 : 0)
    this.last = time
    let stale = false
    if (this.loaded) {
      if (this.change) {
        const change = this.change
        change.time += dt
        const t = Math.min(1, change.time / 0.6)
        this.weights = Object.fromEntries(Object.entries(change.from).map(([k, w]) => [k, w * (1 - ease(t))]))
        this.weights[change.to] = (this.weights[change.to] ?? 0) + ease(t)
        if (t === 1) {
          this.weights = { [change.to]: 1 }
          this.change = null
        }
        stale = true
      }
      if (this.move) {
        const move = this.move
        move.time += dt
        const t = ease(Math.min(1, move.time / move.dura))
        // attorno al corpo, non attraverso: altezza e giro si mescolano a parte
        const giro = move.da.theta + move.arco * t, phi = move.da.phi + (move.a.phi - move.da.phi) * t
        this.look({
          target: move.from.target.clone().lerp(move.to.target, t),
          from: new THREE.Vector3().setFromSphericalCoords(1, phi, giro),
          distance: move.from.distance + (move.to.distance - move.from.distance) * t,
        })
        if (t === 1) this.move = null
      }
      if (this.running) {
        const before = this.frame
        const rush = this.loaded.skin.rushes ? (this.weights.tempo ?? 0) : 0
        this.clock = (this.clock + dt * this.fps * this.speed * (1 + rush)) % this.frames
        stale ||= before !== this.frame
      }
      if (stale) this.draw()
    }
    this.renderer.render(this.scene, this.camera)
    if (this.loaded && (this.running || this.change || this.move)) this.wake()
    else this.last = 0
  }

  view({ center, from, height, width }) {
    const { clientHeight: h } = this.canvas, libero = Math.max(0.3, (h - this.spazio.su - this.spazio.giu) / (h || 1))
    const tall = Math.max(height / libero, width / this.camera.aspect)
    return {
      target: new THREE.Vector3(...center),
      from: new THREE.Vector3(...from).normalize(),
      distance: tall / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))),
    }
  }

  /** L'inquadratura scelta dalla raccolta, un poco più stretta: sul telefono lo spazio è poco. */
  intera() {
    const { camera } = this.loaded.skin.clip.header
    return this.view({ ...camera, height: camera.height * 0.95, width: camera.width * 0.84 })
  }

  /** Tutto l'esercizio da una direzione, con la misura giusta per quel lato. */
  whole(from) {
    const { bounds, camera } = this.loaded.skin.clip.header
    if (!bounds) return this.view({ ...camera, from })
    const verso = new THREE.Vector3(...from).normalize(), destra = new THREE.Vector3().crossVectors(up, verso).normalize(), alto = new THREE.Vector3().crossVectors(verso, destra)
    const [a, b] = bounds, mezzo = [0, 1, 2].map((i) => (a[i] + b[i]) / 2), lati = [0, 1, 2].map((i) => b[i] - a[i])
    const lungo = (v) => lati.reduce((t, l, i) => t + l * Math.abs(v.getComponent(i)), 0)
    return this.view({ center: mezzo, from, height: lungo(alto) * 1.12, width: lungo(destra) * 1.12 })
  }

  /** Da dove si vede meglio un muscolo adesso: di fronte alla sua pelle. Se sta sui due fianchi, dal fianco più vicino. */
  closeUp(muscle) {
    const { points: p, normals: n, triangles, clip } = this.loaded.skin
    let start = 0
    for (let g = 0; g < muscle; g++) start += clip.header.counts[g]
    const end = start + clip.header.counts[muscle], qui = this.camera.position.clone().sub(this.controls.target).normalize()
    const somma = (lato) => {
      const c = new THREE.Vector3(), v = new THREE.Vector3()
      let k = 0
      for (let i = start; i < end; i++) {
        const j = 3 * triangles[i]
        if (lato && p[j] * lato < 0) continue
        c.x += p[j]; c.y += p[j + 1]; c.z += p[j + 2]
        v.x += n[j]; v.y += n[j + 1]; v.z += n[j + 2]
        k++
      }
      return k ? { c: c.divideScalar(k), v: v.divideScalar(k) } : null
    }
    let s = somma(0)
    if (!s) return this.home
    const solo = Math.hypot(s.v.x, s.v.z) < 0.35 && somma(qui.x < 0 ? -1 : 1)
    if (solo) s = solo
    // un poco di lato, mai da sotto e mai a piombo
    const from = new THREE.Vector3(s.v.x, 0, s.v.z)
    if (from.length() < 0.12) from.set(qui.x, 0, qui.z)
    from.normalize().applyAxisAngle(up, 0.45)
    from.y = THREE.MathUtils.clamp(s.v.y, 0.12, 0.9)
    return this.view({ center: s.c.toArray(), from: from.toArray(), height: 1.05, width: 1.05 })
  }

  look({ target, from, distance }) {
    this.controls.target.copy(target)
    this.camera.position.copy(target).addScaledVector(from, distance)
    this.camera.lookAt(target)
    this.camera.updateMatrixWorld()
  }

  go(to, dura = 0.6) {
    if (this.calmo) return this.look(to)
    const from = this.camera.position.clone().sub(this.controls.target), distance = from.length()
    from.normalize()
    const da = new THREE.Spherical().setFromVector3(from), a = new THREE.Spherical().setFromVector3(to.from)
    const arco = THREE.MathUtils.euclideanModulo(a.theta - da.theta + Math.PI, 2 * Math.PI) - Math.PI
    this.move = { from: { target: this.controls.target.clone(), distance }, to, da, a, arco, dura: dura + 0.2 * Math.abs(arco), time: 0 }
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.setViewOffset(w, h, 0, (this.spazio.giu - this.spazio.su) / 2, w, h)
    const header = this.loaded?.skin.clip.header
    if (header && this.home) {
      this.home = this.intera()
      const guide = this.mistake && header.guides?.[this.mistake.id]
      if (!this.move) this.look(guide ? this.view(guide) : this.muscle ? this.closeUp(this.muscle) : this.home)
    }
    this.wake()
  }

  pick(event) {
    if (!this.loaded || !this.onMuscolo) return
    const box = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster()
    ray.setFromCamera(
      new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      this.camera,
    )
    const { points, triangles, clip } = this.loaded.skin
    const [a, b, c, hit] = [0, 0, 0, 0].map(() => new THREE.Vector3())
    let nearest = Infinity
    let muscle = 0
    let start = 0
    clip.header.counts.forEach((size, group) => {
      for (let i = start; i < start + size; i += 3) {
        a.fromArray(points, 3 * triangles[i])
        b.fromArray(points, 3 * triangles[i + 1])
        c.fromArray(points, 3 * triangles[i + 2])
        if (!ray.ray.intersectTriangle(a, b, c, false, hit)) continue
        const distance = hit.distanceTo(ray.ray.origin)
        if (distance < nearest) {
          nearest = distance
          muscle = group
        }
      }
      start += size
    })
    this.onMuscolo(muscle)
  }
}

const up = new THREE.Vector3(0, 1, 0)
const head = new THREE.Vector3()
const tail = new THREE.Vector3()

function equipment(asset) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(asset.floats('positions'), 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(asset.floats('normals'), 3))
  geometry.setIndex(new THREE.BufferAttribute(asset.array('indices', Uint16Array), 1))
  let start = 0
  const materials = asset.header.colors.map((color, i) => {
    geometry.addGroup(start, asset.header.counts[i], i)
    start += asset.header.counts[i]
    return new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })
  })
  return new THREE.Mesh(geometry, materials)
}

/** Benches, bands and machines are made of cylinders, boxes and balls. */
function primitive([shape, width, depth, color]) {
  const geometry =
    shape === 0 ? new THREE.CylinderGeometry(0.5, 0.5, 1, 24) : shape === 1 ? new THREE.BoxGeometry() : new THREE.SphereGeometry(0.5, 24, 16)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: STEEL.includes(color) ? 0.35 : 0.72 }))
  mesh.scale.set(width, 1, depth)
  return mesh
}

function stretch(mesh, ends, at) {
  tail.set(ends[at], ends[at + 1], ends[at + 2])
  head.set(ends[at + 3], ends[at + 4], ends[at + 5])
  const length = tail.distanceTo(head)
  mesh.visible = length > 0.0001
  if (!mesh.visible) return
  mesh.position.lerpVectors(tail, head, 0.5)
  mesh.scale.y = length
  mesh.quaternion.setFromUnitVectors(up, head.sub(tail).divideScalar(length))
}

function place(mesh, at, i) {
  mesh.position.set(at[i], at[i + 1], at[i + 2])
  mesh.quaternion.set(at[i + 3], at[i + 4], at[i + 5], at[i + 6]).normalize()
}

function floor(spots) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  for (const [x, z, radius, opacity] of spots) {
    const [cx, cy, r] = [(x + 1.25) * 204.8, (z + 1.25) * 204.8, radius * 204.8]
    const fade = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    fade.addColorStop(0, `rgba(0, 0, 0, ${opacity})`)
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 512, 512)
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }))
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
