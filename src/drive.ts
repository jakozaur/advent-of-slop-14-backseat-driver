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
import { taxiModel } from './models'
import { City } from './city'
import { Encounters } from './encounters'
import { clamp, smooth, Leg, grid, straight, nextDeck, incidents, type Incident } from './route'
import { panorama } from './sky'

const stages = ['Sunny', 'Bay fog', 'Drizzle', 'Heavy rain', 'Storm', 'Whiteout']
const fares = ['Ferry Building', 'North Beach', 'Chinatown', 'Nob Hill', 'The Marina', 'Russian Hill']
export class Drive {
  private scene = new Scene()
  private camera = new PerspectiveCamera(55, 1, 0.1, 210)
  private renderer = new WebGLRenderer({ antialias: true, alpha: true })
  private fog = new FogExp2(0xc5e7ee, 0.008)
  private city = new City()
  private encounters = new Encounters()
  private taxi = taxiModel()
  private fresh = true
  private deck = nextDeck(true)
  private leg = new Leg(0, -grid, 0, this.deck.shift()!, 0)
  private progress = 0
  private answered: number | null = null
  private elapsed = 0
  private heading = 0
  private guide = document.querySelector<HTMLElement>('#guide')!
  private alert = document.querySelector<HTMLElement>('#warning')!
  private lights = [-1, 1].map((s) => {
    const mesh = new Mesh(new BoxGeometry(0.52, 0.144, 0.045), new MeshBasicMaterial({ color: 0xffe6ba }))
    mesh.position.set(0.7 * s, 0.95, 2.25)
    return mesh
  })
  private world = document.querySelector<HTMLElement>('#world')!
  private mist = document.querySelector<HTMLElement>('#mist')!
  private rain = document.querySelector<HTMLCanvasElement>('#rain')!
  private sky = [0, 1, 2, 3].map(panorama)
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
  private brakeTime = 0
  private cooldown = 0
  private noticeTime = 0

  private stage = 0
  private riderIndex = 0
  private streak = 0
  private target = new Vector3()
  private mic = false
  distance = 0
  tips = 0
  saves = 0
  crash: Incident | undefined
  constructor(private tone: (kind: 'brake' | 'save' | 'crash' | 'fare' | 'bell') => void) {
    this.scene.fog = this.fog
    const light = new DirectionalLight(0xffe3b2, 2.18)
    light.position.set(-6, 10, 5)
    this.scene.add(light, new HemisphereLight(0xfffaff, 0xafbbe0, 2.06), this.taxi, this.city, this.encounters)
    this.taxi.add(...this.lights)
    this.world.append(...this.sky, this.renderer.domElement)
    for (const canvas of this.sky)
      canvas.style.cssText = 'position:absolute;top:0;width:max(100%,150vh);height:100%'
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
    this.camera.fov = w < h ? 64 : 57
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
    this.deck = nextDeck(this.fresh)
    this.fresh = false
    this.leg = new Leg(0, -grid, 0, this.deck.shift()!, 0)
    this.progress = this.elapsed = this.heading = 0
    this.answered = null
    this.brakeTime = this.cooldown = 0
    this.say(mic ? 'Shout to brake!' : 'Space or tap to brake', 1.45)
    this.draw()
  }
  private say(text: string, duration = 1.15) {
    this.notice.textContent = text
    this.noticeTime = duration
  }
  get dangerActive() {
    return !!this.leg.kind && this.progress >= this.leg.start && this.answered === null && !this.crash
  }
  brake() {
    if (this.crash || this.cooldown > 0) return
    this.tone('brake')
    if (!this.dangerActive) {
      this.streak = 0
      this.brakeTime = 0.36
      this.cooldown = 1.13
      this.say('False alarm!', 0.72)
      return
    }
    this.answered = this.progress
    this.elapsed = 0
    const kind = this.leg.kind
    this.brakeTime = kind === 'corner' ? 0.69 : kind === 'pod' ? 0.8 : 1.55
    this.cooldown = this.brakeTime + 0.15
    this.saves++
    this.streak++
    const close = this.leg.deadline - this.progress < 8
    const tip = Math.min(5, 1 + this.streak) + (close ? 2 : 0)
    this.tips += tip
    this.say(
      (close ? 'Close call!' : kind === 'corner' ? 'Easy does it!' : kind === 'pod' ? 'Going around!' : 'Safe!') +
        ' +$' +
        tip,
    )
    this.tone('save')
  }
  tick(dt: number) {
    if (this.crash) return
    this.time += dt
    this.noticeTime -= dt
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.brakeTime = Math.max(0, this.brakeTime - dt)
    if (this.answered !== null) this.elapsed += dt
    const difficulty = clamp(this.distance / 1800)
    const { turn, kind, deadline, length } = this.leg
    const cruising = 13 + 6 * difficulty
    const speedLimit = turn === 1 ? 6.6 : 8
    const gap = deadline - this.progress
    const safeTurn = turn && (kind !== 'corner' || this.answered !== null)
    let targetSpeed = safeTurn
      ? Math.min(cruising, Math.sqrt(speedLimit ** 2 + 14 * Math.max(0, straight - this.progress)))
      : cruising
    if (safeTurn && kind === 'corner') targetSpeed = Math.min(targetSpeed, speedLimit + 1.5)
    let decel = 16
    if (this.brakeTime > 0) {
      if (this.answered === null) targetSpeed = 0
      else if (kind === 'corner') targetSpeed = speedLimit
      else if (kind === 'pod') targetSpeed = gap < 7 ? 0 : 4
      else targetSpeed = 0
      if (this.answered !== null)
        decel = Math.max(decel, (this.speed ** 2 - targetSpeed ** 2) / (2 * Math.max(0.1, gap - 0.4)))
    }
    this.speed = Math.max(this.speed - dt * decel, Math.min(targetSpeed, this.speed + dt * 10))
    const alreadyActive = this.dangerActive
    this.distance += this.speed * dt
    this.progress += this.speed * dt
    if (this.dangerActive && !alreadyActive && kind === 'tram') this.tone('bell')
    if (this.dangerActive && this.progress >= deadline) {
      this.crash = kind!
      this.speed = 0
      this.tone('crash')
      this.say(kind === 'corner' ? 'Missed the turn!' : kind === 'artist' ? 'Sensor stickered!' : 'Crunch!')
    }
    if (this.progress >= length) {
      this.progress -= length
      if (!this.deck.length) this.deck = nextDeck(false)
      this.leg = this.leg.next(this.deck.shift()!, difficulty)
      this.answered = null
      this.elapsed = 0
    }
    const yaw = this.leg.point(this.progress).yaw
    this.heading += (yaw - this.heading) * (1 - Math.exp(-dt * 5.2))
    this.stage = Math.min(5, Math.floor(this.distance / 245))
    if (this.distance >= (this.riderIndex + 1) * 300) {
      this.tips += 10
      this.riderIndex++
      this.tone('fare')
      this.say('Drop-off! +$10', 1.35)
    }
    this.draw()
  }
  private draw() {
    const z = this.distance,
      s = this.progress,
      leg = this.leg
    const { turn, kind, deadline } = leg
    const wet = clamp((z - 420) / 720)
    const bank = kind === 'pod' ? smooth(s / 13) * smooth((leg.length - s) / 22) : 0
    const fog = Math.max(0.56 * bank, clamp((z - 125) / 1320))
    this.fog.density = 0.011 + fog * 0.022
    this.mist.style.opacity = String(fog * 0.78)
    const pass = kind === 'pod' && this.answered !== null ? smooth(this.elapsed / 1.12) * smooth((56 - s) / 12) : 0
    const p = leg.point(s, -3.35 * pass)
    const grade = (leg.point(s + 2).y - leg.point(s - 2).y) / 4
    this.city.update(p.x, p.z)
    this.city.signals(kind === 'tram' ? leg.heading + Math.PI / 2 : leg.heading)
    this.encounters.draw(leg, s, this.time, this.answered, this.elapsed)
    const braking = this.brakeTime > 0 || !!this.crash
    this.lights.forEach((l) => (l.visible = braking))
    this.taxi.position.set(p.x, p.y + 0.02, p.z)
    const drift =
      kind === 'pod' && this.answered !== null
        ? -0.35 * Math.sin(Math.PI * clamp(this.elapsed / 1.12)) + 0.33 * Math.sin(Math.PI * clamp((s - 44) / 12))
        : 0
    this.taxi.rotation.set(
      Math.atan(grade) - (braking ? 0.04 : 0),
      -p.yaw - drift,
      this.crash ? 0.09 : (p.yaw - this.heading) * 0.16,
      'YXZ',
    )
    const camera = this.camera
    const back = camera.aspect < 0.82 ? 8.05 : 8.55
    const backGrade = (p.y - leg.point(s - 6).y) / 6
    camera.position.set(
      p.x - Math.sin(this.heading) * back,
      p.y + 4.21 - backGrade * back + (braking ? 0.12 : 0),
      p.z + Math.cos(this.heading) * back,
    )
    camera.rotation.set(Math.atan(backGrade) - 0.206, -this.heading, 0, 'YXZ')
    camera.updateMatrixWorld()
    this.city.updateMatrixWorld()
    this.city.cull(camera.position, this.heading)
    const direction = this.heading / (Math.PI / 2)
    this.sky.forEach((canvas, i) => {
      const offset = i - direction - 4 * Math.round((i - direction) / 4)
      canvas.style.left = 'calc(50% + ' + offset + ' * max(100%,150vh))'
      canvas.style.translate = '-50% 0'
      canvas.style.display = Math.abs(offset) < 1.02 ? 'block' : 'none'
    })
    this.danger.hidden = this.alert.hidden = !this.dangerActive
    if (this.dangerActive && kind) {
      this.target.copy(this.encounters.target).project(camera)
      this.danger.style.left =
        Math.max(24, Math.min(innerWidth - 24, ((this.target.x + 1) * innerWidth) / 2)) + 'px'
      this.danger.style.top =
        Math.max(innerHeight * 0.32, Math.min(innerHeight * 0.48, ((1 - this.target.y) * innerHeight) / 2)) + 'px'
      if (this.alert.textContent !== incidents[kind][0]) this.alert.textContent = incidents[kind][0]
      this.alert.style.setProperty('--time', 100 * clamp((deadline - s) / (deadline - leg.start)) + '%')
    }
    this.world.classList.toggle('stickered', this.crash === 'artist')
    this.guide.hidden = !turn
    this.guide.textContent =
      (turn === -1 ? '↰ Left' : '↱ Right') + (s < straight ? ' · ' + Math.ceil(straight - s) + ' m' : '')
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
    this.notice.hidden = this.noticeTime <= 0 || this.dangerActive
    this.distanceText.textContent = Math.floor(z).toLocaleString('en-US') + ' m'
    this.weatherText.textContent = bank > 0.3 && this.stage < 3 ? 'Fog bank' : stages[this.stage]!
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
