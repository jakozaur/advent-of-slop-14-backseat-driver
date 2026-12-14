import {
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  BoxGeometry,
} from 'three'
import { actor, block, blockSize, hazards, taxiModel, traffic, type Hazard } from './models'
import { panorama } from './sky'

const lane = 2.15,
  count = 15,
  crossing = blockSize * 5
const height = (z: number) => -0.135 * z + 2.35 * Math.sin(z * 0.039)
const slope = (z: number) => (height(z + 1) - height(z - 1)) / 2
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const stages = ['Sunny', 'Bay fog', 'Drizzle', 'Heavy rain', 'Storm', 'Whiteout']
const fares = ['Ferry Building', 'North Beach', 'Chinatown', 'Nob Hill', 'The Marina', 'Russian Hill']
const quips = [
  '“Five stars for the lungs.”',
  '“I almost spilled my latte!”',
  '“Good human.”',
  '“Did the car see that?”',
  '“My last taxi was a bike.”',
  '“You should drive.”',
]

export class Drive {
  private scene = new Scene()
  private camera = new PerspectiveCamera(55, 1, 0.1, 210)
  private renderer = new WebGLRenderer({ antialias: true, alpha: true })
  private fog = new FogExp2(0xc5e7ee, 0.008)
  private roads = Array.from({ length: count }, (_, i) => block(i))
  private actors = hazards.map(actor)
  private taxi = taxiModel()
  private oncoming = traffic()
  private ahead = 0
  private reveal = 34
  private lights = [-1, 1].map((s) => {
    const mesh = new Mesh(new BoxGeometry(0.52, 0.144, 0.045), new MeshBasicMaterial({ color: 0xffe6ba }))
    mesh.position.set(0.7 * s, 0.95, 2.25)
    return mesh
  })
  private world = document.querySelector<HTMLElement>('#world')!
  private mist = document.querySelector<HTMLElement>('#mist')!
  private rain = document.querySelector<HTMLCanvasElement>('#rain')!
  private sky = panorama()
  private danger = document.querySelector<HTMLElement>('#danger')!
  private notice = document.querySelector<HTMLElement>('#notice')!
  private button = document.querySelector<HTMLButtonElement>('#brake')!
  private label = document.querySelector<HTMLElement>('#action')!
  private speedText = document.querySelector<HTMLElement>('#speed')!
  private distanceText = document.querySelector<HTMLElement>('#distance')!
  private weatherText = document.querySelector<HTMLElement>('#weather')!
  private fareText = document.querySelector<HTMLElement>('#fare')!
  private rider = document.querySelector<HTMLElement>('#rider')!
  private speed = 0
  private time = 0
  private next = 0
  private event = -1
  private side = 1
  private span = 0
  private savedAt = 0
  private brakeTime = 0
  private cooldown = 0
  private noticeTime = 0
  private last = -1
  private stage = 0
  private riderIndex = 0
  private streak = 0
  private target = new Vector3()
  private mic = false
  distance = 0
  tips = 0
  saves = 0
  crash: Hazard | undefined
  constructor(private tone: (kind: 'brake' | 'save' | 'crash' | 'fare') => void) {
    this.scene.fog = this.fog
    const light = new DirectionalLight(0xffe3b2, 2.18)
    light.position.set(-6, 10, 5)
    this.scene.add(
      light,
      new HemisphereLight(0xfffaff, 0xafbbe0, 2.06),
      this.taxi,
      this.oncoming,
      ...this.roads,
      ...this.actors,
    )
    this.taxi.add(...this.lights)
    this.world.append(this.sky, this.renderer.domElement)
    this.sky.style.cssText = 'position:absolute;left:50%;top:0;translate:-50% 0;width:max(100%,150vh);height:100%'
    this.renderer.domElement.style.position = 'relative'
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  private resize() {
    const w = innerWidth,
      h = innerHeight
    this.renderer.setPixelRatio(Math.min(1.7, devicePixelRatio, 1800 / Math.max(w, h)))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.fov = w < h ? 64 : 55
    this.camera.updateProjectionMatrix()
    this.rain.width = w
    this.rain.height = h
    if (!this.world.parentElement?.hidden) this.draw()
  }
  useButton() {
    this.mic = false
  }
  reset(mic: boolean) {
    this.mic = mic
    this.distance =
      this.tips =
      this.saves =
      this.time =
      this.speed =
      this.streak =
      this.stage =
      this.riderIndex =
        0
    this.crash = undefined
    this.next = crossing
    this.ahead = 105
    this.reveal = 34
    this.event = this.last = -1
    this.brakeTime = this.cooldown = this.savedAt = 0
    this.say(mic ? 'Shout at the red !' : 'Red ! → Space or tap', 2.3)
    this.draw()
  }
  private say(text: string, duration = 1.15) {
    this.notice.textContent = text
    this.noticeTime = duration
  }
  brake() {
    if (this.crash || this.cooldown > 0) return
    this.tone('brake')
    if (this.event >= 0 && !this.savedAt) {
      this.savedAt = this.next - this.distance
      this.brakeTime = 1.48
      this.cooldown = 1.66
      this.saves++
      this.streak++
      const tip = Math.min(5, 1 + this.streak)
      this.tips += tip
      this.say('Safe! +$' + tip + ' tip')
      this.tone('save')
    } else {
      this.streak = 0
      this.brakeTime = 0.39
      this.cooldown = 1.55
      this.say('False alarm!', 0.72)
    }
  }
  private spawn() {
    const pool = Math.min(hazards.length, 3 + Math.floor(this.distance / 60))
    let i = 0
    if (this.last !== -1) {
      do {
        i = Math.floor(Math.random() * pool)
      } while (i === this.last)
    }
    this.event = this.last = i
    this.side = this.saves === 0 || Math.random() < 0.5 ? 1 : -1
    this.span = this.next - this.distance
    this.noticeTime = 0
  }
  tick(dt: number) {
    if (this.crash) return
    this.time += dt
    this.noticeTime -= dt
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.brakeTime = Math.max(0, this.brakeTime - dt)
    const difficulty = clamp(this.distance / 1850)
    const cruise = 12 + 9 * difficulty
    const braking = this.brakeTime > 0
    // A successful intervention stops short of the crossing, even for a last-second shout.
    const decel = this.savedAt
      ? Math.max(
          13,
          this.speed / Math.max(0.05, this.brakeTime - 0.47),
          (this.speed * this.speed) / (2 * Math.max(0.1, this.next - this.distance - 3.1)),
        )
      : 17
    this.speed = braking ? Math.max(0, this.speed - decel * dt) : Math.min(cruise, this.speed + dt * 13)
    this.distance += this.speed * dt
    const yielding =
      this.event >= 0 &&
      this.ahead - (this.next - this.distance) > 5 &&
      this.ahead - (this.next - this.distance) < 9
    this.ahead -= (this.speed + (yielding ? 0 : 10)) * dt
    if (this.ahead < -14) this.ahead = 128 + Math.random() * 40
    const gap = this.next - this.distance
    const stage = Math.min(5, Math.floor(this.distance / 240))
    if (stage !== this.stage) {
      this.stage = stage
      this.say(stages[stage] + ' ahead')
    }
    if (this.distance >= (this.riderIndex + 1) * 300) {
      this.tips += 10
      this.riderIndex++
      this.tone('fare')
      this.say('Drop-off! +$10', 1.45)
    }
    if (this.event < 0 && gap <= this.reveal - 5 * difficulty) this.spawn()
    if (this.event >= 0) {
      if (!this.savedAt && gap <= 3) {
        this.crash = hazards[this.event]!
        this.speed = 0
        this.tone('crash')
        this.say('Crunch!')
      } else if (this.savedAt && this.brakeTime <= 0) {
        this.event = -1
        this.savedAt = 0
        this.next += crossing
        // Some crossings stay clear. Later incidents give less advance warning.
        if (this.saves > 2 && Math.random() < 0.16) this.next += crossing
        this.reveal = 27 + Math.random() * 10
        if (this.saves % 3 === 0) this.say(quips[Math.floor(Math.random() * quips.length)]!, 1.45)
      }
    }
    this.draw()
  }
  private draw() {
    const z = this.distance,
      y = height(z),
      grade = slope(z),
      wet = clamp((z - 460) / 670)
    const fog = clamp((z - 150) / 1240)
    this.fog.density = 0.007 + fog * 0.031
    this.mist.style.opacity = String(fog * 0.83)
    const start = Math.floor(z / blockSize) - 1
    for (let i = start; i < start + count; i++) {
      const tile = this.roads[(i + count) % count]!
      const a = i * blockSize,
        before = height(a - 6),
        after = height(a + 6)
      tile.matrixAutoUpdate = false
      tile.matrix.set(
        1,
        0,
        0,
        0,
        0,
        1,
        (before - after) / 12,
        (after + before) / 2 - y,
        0,
        0,
        1,
        z - a,
        0,
        0,
        0,
        1,
      )
      tile.matrixWorldNeedsUpdate = true
    }
    const braking = this.brakeTime > 0 || !!this.crash
    this.lights.forEach((l) => (l.visible = braking))
    this.taxi.position.set(lane, 0.015, 0)
    this.taxi.rotation.x = grade - (braking ? 0.042 : 0)
    this.taxi.rotation.z = this.crash ? 0.09 : 0
    const camera = this.camera
    this.oncoming.position.set(-2.2, height(z + this.ahead) - y, -this.ahead)
    this.oncoming.rotation.set(slope(z + this.ahead), Math.PI, 0)
    const portrait = camera.aspect < 0.82
    const back = portrait ? 8.05 : 8.55
    camera.position.set(lane, 4.25 - back * grade + (braking ? 0.12 : 0), back)
    camera.rotation.x = Math.atan(grade) - 0.197
    camera.updateMatrixWorld()
    this.danger.hidden = this.event < 0 || !!this.savedAt || !!this.crash
    this.actors.forEach((unit, index) => {
      unit.visible = index === this.event
      if (!unit.visible) return
      const gap = this.next - z
      const startX = this.side === 1 ? 7.65 : -7.65
      const arrival = clamp((this.span - (this.savedAt || gap)) / (this.span - 3))
      const here = startX + (lane - startX) * arrival
      const x = this.savedAt ? here + (-this.side * 9.5 - here) * (1 - this.brakeTime / 1.48) : here
      unit.position.set(x, height(this.next) - y, -gap)
      unit.rotation.y = this.side === 1 ? Math.PI : 0
      unit.children.forEach((part, i) => {
        if (i > 0) part.rotation.z = Math.sin(this.time * 13) * 0.49 * ([1, 4].includes(i) ? 1 : -1)
      })
      if (!this.savedAt && !this.crash) {
        this.target.copy(unit.position)
        this.target.y += index < 2 ? 1.55 : 2.28
        this.target.project(camera)

        this.danger.style.left =
          Math.max(24, Math.min(innerWidth - 24, ((this.target.x + 1) * innerWidth) / 2)) + 'px'
        this.danger.style.top = Math.min(innerHeight * 0.48, ((1 - this.target.y) * innerHeight) / 2) + 'px'
      }
    })
    this.renderer.render(this.scene, camera)
    const c = this.rain.getContext('2d')!
    c.clearRect(0, 0, innerWidth, innerHeight)
    if (wet > 0) {
      c.strokeStyle = 'rgba(233,250,255,.55)'
      c.lineWidth = 1.4
      c.beginPath()
      for (let j = 0; j < wet * innerWidth * 0.58; j++) {
        const x = ((j * 617.67 + this.time * 142) % (innerWidth + 40)) - 20
        const v = (j * 197.13 + this.time * (640 + (j % 11) * 29)) % (innerHeight + 40)
        c.moveTo(x, v)
        c.lineTo(x + 3, v + 11 + wet * 11)
      }
      c.stroke()
    }
    this.notice.hidden = this.noticeTime <= 0
    this.distanceText.textContent = Math.floor(z).toLocaleString('en-US') + ' m'
    this.weatherText.textContent = stages[this.stage]!
    this.fareText.textContent = '$' + this.tips
    this.rider.textContent = '→ ' + fares[this.riderIndex % fares.length]
    this.speedText.textContent = Math.round(this.speed * 2.237) + ' mph'
    this.label.textContent = braking
      ? 'Braking!'
      : this.cooldown
        ? 'Recovering…'
        : this.mic
          ? 'Shout or tap!'
          : 'Space / Tap'
    this.button.classList.toggle('active', braking)
  }
}
