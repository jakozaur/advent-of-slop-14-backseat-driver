import { Group, Vector3 } from 'three'
import { actor, ballModel, cableCar, cone, traffic, turnMark } from './models'
import { clamp, smooth, straight, type Leg } from './route'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const halfTurn = Math.PI / 2

export class Encounters extends Group {
  private units = {
    dog: actor('Dog'),
    cat: actor('Cat'),
    artist: actor('Artist'),
    cart: actor('Cart'),
    bin: actor('Wheelie bin'),
    pod: actor('Zoox'),
    waymo: actor('Waymo'),
    bike: actor('Cyclist'),
    tram: cableCar(),
  }
  private arrows = Array.from({ length: 5 }, turnMark)
  private ball = ballModel()
  private cones = Array.from({ length: 3 }, cone)
  private traffic = traffic()
  private parked = traffic()
  target = new Vector3()
  constructor() {
    super()
    this.add(...Object.values(this.units), ...this.arrows, this.ball, ...this.cones, this.traffic, this.parked)
  }
  draw(leg: Leg, s: number, time: number, answered: number | null, elapsed: number) {
    const { kind, start, deadline, turn } = leg
    const saved = answered !== null
    const progress = clamp(((answered ?? s) - start) / (deadline - start))
    const after = clamp(elapsed / 1.65)
    const away = smooth(after)
    for (const obj of this.children) obj.visible = false
    this.arrows.forEach((mark, i) => {
      if (!turn) return
      const p = leg.point(straight + ((leg.length - straight) * (i + 0.5)) / 5)
      mark.visible = true
      mark.position.set(p.x, p.y, p.z)
      mark.rotation.y = -p.yaw
      if (i === 2) this.target.set(p.x, p.y + 1.35, p.z)
    })
    // Passing traffic in the other lane is harmless.
    if (kind === null || kind === 'dog' || kind === 'bin' || kind === 'cat') {
      const d = 47 - 1.15 * s
      const p = leg.point(d, -4.3)
      this.traffic.visible = d > -13
      this.traffic.position.set(p.x, p.y, p.z)
      this.traffic.rotation.set(
        -Math.atan((leg.point(d + 1).y - leg.point(d - 1).y) / 2),
        Math.PI - p.yaw,
        0,
        'YXZ',
      )
    }
    if (kind === 'cat') {
      const hood = leg.point(24, 3.62)
      this.parked.visible = true
      this.parked.position.set(hood.x, hood.y, hood.z)
      this.parked.rotation.set(Math.atan((leg.point(25).y - leg.point(23).y) / 2), -hood.yaw, 0, 'YXZ')
    }
    if (!kind || kind === 'corner') return
    const unit = this.units[kind]
    if (s < start - 7 && kind !== 'pod' && kind !== 'waymo' && kind !== 'tram') return
    if (saved && after >= 1 && kind !== 'pod' && kind !== 'waymo' && kind !== 'bike') return
    let d = deadline + 2.7,
      x = 0,
      up = 0,
      roll = 0,
      yaw = Math.PI,
      mark = 2.2
    const t = progress
    switch (kind) {
      case 'bin': {
        // Pivot around the bottom edge before tumbling downhill.
        const angle = ((smooth(t * 1.6) + away * 2) * Math.PI) / 2
        x = mix(2.4 * (1 - t), -5.8, away)
        d += 4 * (1 - t) - 3 * after
        roll = angle
        up = 0.64 * Math.abs(Math.cos(angle)) + 0.54 * Math.abs(Math.sin(angle)) - 0.64 * Math.cos(angle)
        yaw = 0
        mark = 1.6
        break
      }
      case 'dog': {
        x = mix(5.1 * (1 - t), -9.3, away)
        d += Math.sin(t * 5)
        up = Math.abs(Math.sin(time * 10)) * 0.16
        const b = leg.point(d + 0.7, x - 1.7)
        this.ball.visible = true
        this.ball.position.set(b.x, b.y + Math.abs(Math.sin(time * 7)) * 0.55, b.z)
        mark = 1.6
        break
      }
      case 'cat':
        d = mix(25.71, d, smooth(t * 1.35))
        x = mix(3.55 * (1 - smooth(t * 1.4)), 5.9, away)
        up = Math.max(0, 1.3 * (1 - t * 1.6) + Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.68)
        up *= 1 - away
        yaw = saved ? 0 : Math.PI
        mark = 1.43
        break
      case 'cart':
        x = mix(-9.7 * (1 - t) - 0.63, 6.36, away)
        yaw = 0
        break
      case 'artist':
        x = mix(-6.9 * (1 - smooth(t)), -7.6, away)
        up = Math.abs(Math.sin(time * 13)) * 0.12
        yaw = saved ? Math.PI : 0
        break
      case 'waymo':
        d += 1.75 + 16 * (1 - t) - after * 40
        x = mix(-4.3 * (1 - smooth(t * 1.4)), -4.3, smooth(after * 2.7))
        yaw = -halfTurn + 0.22 * Math.sin(Math.PI * t) - 0.46 * Math.sin(Math.PI * clamp(after * 2.7))
        break
      case 'pod':
        d += 1.9
        yaw = halfTurn
        mark = 2.79
        break
      case 'bike':
        d -= 9 * (1 - t)
        d += elapsed * 6.2
        x = mix(1.95 * (1 - smooth(t)), 1.9, away)
        yaw = halfTurn + 0.46 * Math.sin(t * Math.PI) - 0.42 * Math.sin(after * Math.PI)
        roll = 0.12 * Math.sin(t * Math.PI)
        this.cones.forEach((cone, i) => {
          const p = leg.point(deadline + i * 1.26, 1.97)
          cone.visible = true
          cone.position.set(p.x, p.y, p.z)
        })
        break
      case 'tram':
        d = 58
        x = mix(-17 * (1 - t), 18, away)
        mark = 3.95
        yaw = 0
        break
    }
    const p = leg.point(d, x)
    unit.visible = true
    unit.position.set(p.x, p.y + up, p.z)
    const slope = Math.atan((leg.point(d + 1).y - leg.point(d - 1).y) / 2)
    unit.rotation.set(slope * Math.sin(yaw), yaw - p.yaw, roll, 'YXZ')
    if (kind === 'bike' || kind === 'dog' || kind === 'cat' || kind === 'cart' || kind === 'artist') {
      unit.children.forEach((part, i) => {
        if (i > 0)
          part.rotation.z = Math.sin(time * (kind === 'cart' ? 8 : 13)) * 0.49 * ([1, 4].includes(i) ? 1 : -1)
      })
    }
    this.target.set(p.x, p.y + up + mark, p.z)
  }
}
