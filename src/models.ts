import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const cube = new BoxGeometry()
const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.16)
const simpleRound = new RoundedBoxGeometry(1, 1, 1, 1, 0.16)
const tube = new CylinderGeometry(0.5, 0.5, 1, 16)
const ball = new IcosahedronGeometry(0.5, 1)
const paint = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
const ink = 0x14203c,
  tire = 0x182039,
  glass = 0x175476,
  ivory = 0xfff2d1
export const yellow = 0xffb415
const colors = [0xef5445, 0x3fc4bd, 0x779ada, ivory, 0xf98b34, 0x324d71]

// Bake the little painted pieces into one draw call per moving object or city block.
class Model {
  points: number[] = []
  normals: number[] = []
  colors: number[] = []
  add(
    shape: BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const t = new Matrix4().compose(
      new Vector3(x, y, z),
      new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
      new Vector3(w, h, d),
    )
    const n = new Matrix3().getNormalMatrix(t)
    const v = new Vector3(),
      color = new Color(c)
    const pos = shape.getAttribute('position'),
      normal = shape.getAttribute('normal')
    for (let i = 0; i < (shape.index?.count ?? pos.count); i++) {
      const j = shape.index?.getX(i) ?? i
      v.fromBufferAttribute(pos, j).applyMatrix4(t)
      this.points.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, j).applyNormalMatrix(n)
      this.normals.push(v.x, v.y, v.z)
      this.colors.push(color.r, color.g, color.b)
    }
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, ry = 0) {
    this.add(cube, c, x, y, z, w, h, d, 0, ry, rz)
  }
  mesh() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    geo.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    return new Mesh(geo, paint)
  }
}

function vehicle(color: number, type: 'taxi' | 'pod' | 'cab' | 'car') {
  const m = new Model(),
    taxi = type === 'taxi',
    pod = type === 'pod'
  const shell = type === 'car' ? simpleRound : round
  const high = pod ? 1.98 : 1.55
  m.add(tube, 0x26304b, 0, 0.026, 0, 2.52, 0.012, 4.65)
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      m.add(tube, tire, s * 0.91, 0.38, e * 1.28, 0.77, 0.34, 0.77, 0, 0, Math.PI / 2)
      m.add(tube, 0x8795a5, s * 1.09, 0.38, e * 1.28, 0.43, 0.04, 0.43, 0, 0, Math.PI / 2)
      m.add(tube, ink, s * 1.12, 0.38, e * 1.28, 0.25, 0.04, 0.25, 0, 0, Math.PI / 2)
    }
  m.add(shell, ink, 0, 0.5, 0, 2.09, 0.44, 4.25)
  m.add(shell, color, 0, 0.85, 0, 2.14, 0.79, 4.35)
  m.add(shell, ink, 0, 1.21, 0.06, 1.97, high - 0.62, pod ? 4.1 : 3.26)
  m.add(shell, glass, 0, 1.27, 0.06, 1.94, high - 0.73, pod ? 4.14 : 3.28)
  const roof = 1.27 + (high - 0.73) / 2
  m.add(shell, color, 0, roof, 0, 1.87, 0.15, pod ? 3.92 : 2.79)
  for (const s of [-1, 1]) {
    m.box(ink, s * 0.972, 1.38, 0, 0.07, high - 0.93, 0.12)
    m.add(shell, ink, s * 1.09, 1.29, -0.93, 0.35, 0.21, 0.23)
    m.add(shell, color, s * 1.1, 1.33, -0.93, 0.32, 0.16, 0.25)
    m.add(shell, 0x521e31, s * 0.7, 0.92, 2.12, 0.65, 0.26, 0.18)
    m.add(shell, 0xf82728, s * 0.7, 0.94, 2.195, 0.56, 0.14, 0.075)
    m.add(shell, ivory, s * 0.7, 0.93, -2.14, 0.55, 0.18, 0.1)
    m.box(0xde362c, s * 0.84, 0.51, 2.1, 0.23, 0.06, 0.1)
    if (taxi)
      for (let j = 0; j < 12; j++) m.box(ink, s * 1.074, 0.89 + 0.1 * (j % 2), j * 0.13 - 0.6, 0.02, 0.1, 0.132)
  }
  m.box(ink, 0, 0.65, 2.16, 0.65, 0.23, 0.06)
  m.box(ivory, 0, 0.65, 2.2, 0.53, 0.17, 0.03)
  if (taxi) {
    for (let j = 0; j < 7; j++) m.box(ink, (j - 3) * 0.06, 0.65, 2.22, 0.03, 0.095, 0.01)
    for (let j = 0; j < 12; j++) m.box(ink, (j - 5.5) * 0.11, 1.028 + (j % 2) * 0.081, 2.17, 0.11, 0.081, 0.037)
    m.box(ink, 0, roof - 0.015, 1.42, 1.76, 0.08, 0.23)
    for (const [x, w] of [
      [-0.43, 0.26],
      [-0.206, 0.096],
    ] as const) {
      m.box(0x4689a4, x, 1.42, 1.701, w, 0.308, 0.011, -0.52)
    }
  }
  if (type !== 'car') {
    m.add(tube, ink, 0, roof + 0.1, 0, 0.52, 0.25, 0.52)
    m.add(tube, ivory, 0, roof + 0.32, 0, 0.8, 0.29, 0.8)
    m.add(tube, ink, 0, roof + 0.29, 0, 0.824, 0.15, 0.824)
    m.add(tube, 0x00eeff, 0, roof + 0.31, 0, 0.835, 0.068, 0.835)
    for (const s of [-1, 1]) {
      m.add(shell, ivory, s * 0.96, 1.28, 1.38, 0.29, 0.27, 0.25)
      m.add(tube, ink, s * 0.96, 1.28, 1.519, 0.185, 0.05, 0.185, Math.PI / 2)
    }
  }
  return m.mesh()
}

export const taxiModel = () => vehicle(yellow, 'taxi')
export const traffic = () => vehicle(0xfaf8ed, 'cab')
const hazards = ['Dog', 'Cat', 'Pedestrian', 'Waymo', 'Zoox', 'Cyclist', 'Wheelie bin', 'Cart', 'Artist'] as const
export type Hazard = (typeof hazards)[number]

export function actor(kind: Hazard) {
  const group = new Group()
  const m = new Model()
  if (kind === 'Waymo' || kind === 'Zoox') {
    const car = kind === 'Waymo' ? vehicle(0xfaf8ed, 'cab') : vehicle(0x4bddbd, 'pod')
    car.rotation.y = -Math.PI / 2
    group.add(car)
    return group
  }
  const animal = kind === 'Dog' || kind === 'Cat'
  m.add(tube, 0x29334f, 0, 0.028, 0, animal ? 1.55 : 1.1, 0.025, 0.66)
  if (animal) {
    const dog = kind === 'Dog',
      fur = dog ? 0xf58a28 : 0x575778
    m.add(round, fur, 0, 0.49, 0, 1.08, 0.54, 0.51)
    m.add(round, ivory, 0.23, 0.4, 0, 0.68, 0.39, 0.52)
    m.add(round, fur, 0.42, 0.81, 0, 0.62, 0.56, 0.59)
    for (const side of [-1, 1]) {
      m.box(fur, 0.32, 1.13, side * 0.19, 0.21, 0.29, 0.17, -0.2)
      m.box(ink, 0.675, 0.88, side * 0.19, 0.09, 0.1, 0.075)
      m.box(ink, 0.56, 0.89, side * 0.289, 0.078, 0.09, 0.04)
    }
    m.add(round, ivory, 0.7, 0.71, 0, 0.36, 0.24, 0.37)
    m.add(round, ink, 0.875, 0.77, 0, 0.115, 0.115, 0.15)
    m.box(0xf73739, 0.37, 0.605, 0, 0.35, 0.095, 0.557)
    m.box(fur, -0.62, 0.8, 0, 0.155, dog ? 0.51 : 0.85, 0.15, 0.55)
    m.box(ivory, -0.78, dog ? 0.99 : 1.17, 0, 0.16, 0.19, 0.15, 0.55)
    group.add(m.mesh())
    for (const x of [-0.32, 0.32])
      for (const s of [-1, 1]) {
        const leg = new Model()
        leg.box(fur, 0, -0.17, 0, 0.17, 0.32, 0.155)
        leg.box(ivory, 0.03, -0.33, 0, 0.22, 0.11, 0.16)
        const foot = leg.mesh()
        foot.position.set(x, 0.39, s * 0.145)
        group.add(foot)
      }
    group.scale.setScalar(dog ? 1.13 : 0.92)
  } else if (kind === 'Wheelie bin') {
    m.add(round, 0x2cab7c, 0, 0.66, 0, 0.89, 1.09, 0.85)
    m.box(0x163951, 0, 1.2, 0, 1.02, 0.16, 0.94)
    m.box(ivory, 0, 0.8, 0.43, 0.38, 0.29, 0.02)
    for (const s of [-1, 1]) m.add(tube, ink, s * 0.32, 0.15, 0, 0.28, 0.8, 0.28, Math.PI / 2)
    group.add(m.mesh())
  } else {
    const bike = kind === 'Cyclist',
      lift = bike ? 0.23 : 0
    if (bike) {
      for (const s of [-1, 1]) {
        m.add(tube, ink, s * 0.62, 0.38, 0, 0.76, 0.14, 0.76, Math.PI / 2)
        m.add(tube, 0xebd2a4, s * 0.62, 0.38, 0, 0.58, 0.15, 0.58, Math.PI / 2)
        m.box(0xf74638, s * 0.43, 0.69, 0, 0.09, 0.78, 0.09, s * 0.52)
      }
      m.box(0xf74638, 0, 0.66, 0, 0.92, 0.1, 0.12)
      m.box(ink, 0.38, 1.12, 0, 0.14, 0.33, 0.09)
    }
    const skin = 0xc37a50
    if (kind === 'Cart') {
      // Packed cart with a rolled sleeping bag and a paper grocery bag.
      for (const a of [-1, 1]) {
        m.box(0x728798, 1, 0.65, 0.36 * a, 1.15, 0.59, 0.056)
        m.box(ivory, 1, 0.96, 0.36 * a, 1.16, 0.06, 0.076)
        for (const x of [0.58, 1.43]) m.add(tube, ink, x, 0.17, 0.31 * a, 0.28, 0.09, 0.28, Math.PI / 2)
      }
      m.box(0x556978, 1, 0.36, 0, 1.16, 0.11, 0.73)
      m.box(0x8e9ba8, 1.55, 0.65, 0, 0.06, 0.59, 0.76)
      m.box(ink, 0.38, 1.09, 0, 0.12, 0.1, 0.79)
      m.box(0xc39455, 0.77, 0.94, 0, 0.58, 0.67, 0.59)
      m.add(tube, 0x569b8b, 1.21, 1.11, 0, 0.5, 1.06, 0.5, Math.PI / 2)
      m.add(tube, 0x225d59, 1.21, 1.11, 0, 0.27, 1.075, 0.27, Math.PI / 2)
    }
    if (kind === 'Artist') {
      m.box(0xfff6cc, 0.47, 1.32, 0.36, 0.78, 0.85, 0.08, 0.19)
      smile(m, 0.47, 1.32, 0.415, 0.68)
    }
    m.add(
      round,
      bike ? 0xb7e940 : kind === 'Artist' ? 0xa645eb : kind === 'Cart' ? 0x39847c : 0xfa4831,
      0,
      1.09 + lift,
      0,
      0.5,
      0.75,
      0.56,
      bike ? 0.1 : 0,
      0,
      bike ? -0.24 : 0,
    )
    m.add(round, skin, 0.07, 1.64 + lift, 0, 0.44, 0.47, 0.45)
    m.add(round, 0x342138, 0, 1.8 + lift, 0, 0.5, 0.25, 0.49)
    m.add(round, yellow, 0.07, 1.91 + lift, 0, 0.57, 0.21, 0.56)
    m.box(yellow, 0.33, 1.84 + lift, 0, 0.25, 0.06, 0.51)
    m.box(ink, 0.209, 1.67 + lift, 0, 0.14, 0.082, 0.48)
    m.add(round, 0x254295, -0.24, 1.16 + lift, 0, 0.32, 0.55, 0.46)
    for (const s of [-1, 1]) {
      m.box(skin, 0.21, 1.1 + lift, s * 0.305, 0.51, 0.15, 0.15, 0.16)
      m.box(bike ? 0xb7e940 : 0xff6040, 0, 1.22 + lift, s * 0.3, 0.18, 0.39, 0.17, 0.3)
    }
    group.add(m.mesh())
    for (const s of [-1, 1]) {
      const leg = new Model()
      leg.box(0x223963, 0, -0.38, 0, 0.22, 0.77, 0.195)
      leg.box(ivory, 0.06, -0.77, 0, 0.34, 0.14, 0.21)
      const foot = leg.mesh()
      foot.position.set(0, 0.84 + lift, s * 0.14)
      group.add(foot)
    }
  }
  return group
}

export function block(n: number, garden: boolean) {
  const m = new Model()
  m.box(0x485474, 0, -0.11, 0, 20, 0.22, 12.01)
  for (const s of [-1, 1]) {
    m.box(0xffc333, s * 0.125, 0.009, 0, 0.13, 0.012, 12)
    m.box(0xffefd7, s * 4.52, 0.01, 0, 0.11, 0.018, 12)
    m.box(0xdac6ae, s * 8.85, 0.075, 0, 3.7, 0.15, 12)
    m.box(0xbba897, s * 14, -2.05, 0, 9, 4, 12.01)
    m.box(n % 3 ? ivory : 0xf55343, s * 7.08, 0.1, 0, 0.19, 0.2, 12)
    for (let j = 0; j < 4; j++) m.box(0xad998c, s * 9.6, 0.15, j * 3 - 5.99, 4.8, 0.01, 0.035)
    const k = n + (s === 1 ? 7 : 0)
    if (!garden) {
      const wall = [0x4faebd, 0xf7a882, 0x87c9b9, 0xf5c267, 0xca92ac, 0x80a2c2][k % 6]!
      const floors = 2 + (k % 3),
        height = floors * 3.05 + 1.9
      m.box(wall, s * 15, height / 2 - 1.6, 0, 9, height + 3.2, 11.86)
      m.box(0x35425c, s * 14, height, 0, 9.4, 0.28, 12)
      m.box(ivory, s * 10.25, height - 0.32, 0, 0.9, 0.42, 12)
      for (const e of [-1, 1]) {
        m.add(cube, 0x39435b, s * 14.6, height + 1.29, e * 3, 9.5, 0.32, 6.66, e * 0.42)
        m.box(wall, s * 13.9, height + 0.64, e * 2.08, 7.36, 1.56, 4.21)
        if (k % 3 === 0) {
          m.box(glass, s * 10.47, 1.47, e * 3, 0.16, 2.42, 3.95)
          for (let j = 0; j < 9; j++) {
            m.box(j % 2 ? ivory : 0xf05532, s * 9.8, 2.72, e * 3 + (j - 4) * 0.45, 1.6, 0.24, 0.45, 0.22 * s)
            m.box(j % 2 ? ivory : 0xf05532, s * 9.06, 2.45, e * 3 + (j - 4) * 0.45, 0.12, 0.34, 0.45)
          }
        } else m.box(0x425174, s * 10.49, 1.35, e * 3, 0.11, 2.68, 3.95)
        m.box(ivory, s * 10.36, 2.76, e * 3, 0.26, 0.26, 4.18)
      }
      m.box(0x8c4c43, s * 10.42, 1.47, 0, 0.26, 2.79, 1.62)
      for (let j = 0; j < 3; j++) m.box(0xb9a997, s * (9.42 + j * 0.36), 0.24 + j * 0.16, 0, 0.38, 0.18, 2.43)
      for (let f = 0; f < floors; f++) {
        const y = 4.2 + 3.05 * f
        m.box(ivory, s * 10.24, y - 1.36, 0, 0.67, 0.22, 11.97)
        for (const z of [-3.65, 0, 3.65]) {
          const x = z ? 9.8 : 10.4
          if (z) m.box(wall, s * 10.35, y, z, 1.15, 2.94, 2.94)
          m.box(ivory, s * x, y, z, 0.22, 2.28, 2.43)
          m.box(glass, s * (x - 0.12), y, z, 0.055, 1.96, 2.12)
          m.box(0x76b7cb, s * (x - 0.154), y + 0.51, z, 0.035, 0.61, 2.1)
          m.box(ivory, s * (x - 0.2), y, z, 0.1, 2, 0.115)
          m.box(ivory, s * (x - 0.17), y - 1.1, z, 0.46, 0.18, 2.76)
          for (const e of [-1, 1]) m.box(glass, s * (14.9 + z * 0.82), y, e * 5.96, 1.39, 1.93, 0.06)
        }
      }
    }
    if (k % 2 === 0) {
      m.box(0x735142, s * 8, 1.96, -2, 0.38, 3.92, 0.38)
      for (let j = 0; j < 3; j++)
        m.add(
          ball,
          [0x237860, 0x429553, 0x92be4d][j]!,
          s * (7.95 + j * 0.36),
          4 + j * 0.79,
          -2 + j * 0.64,
          3.8 - j * 0.65,
          3.5,
          3.3,
        )
      m.add(tube, 0x384867, s * 6.66, 0.018, -2, 3.7, 0.01, 3.7)
    } else {
      m.box(ink, s * 7.5, 3.55, -4, 0.15, 7.1, 0.15)
      if (n % 5 === 1) {
        m.box(ivory, s * 7.5, 4.14, -4, 2.06, 0.62, 0.09)
        m.box(0x147d61, s * 7.5, 4.14, -3.94, 1.95, 0.52, 0.06)
        m.box(ivory, s * 7.5, 4.14, -3.89, 1.35, 0.105, 0.04)
        for (const e of [-1, 1]) m.box(ivory, s * 6.96, 4.14 + e * 0.09, -3.89, 0.36, 0.09, 0.04, -e * s * 0.51)
      }
      m.box(ink, s * 6.56, 7, -4, 2.03, 0.15, 0.15)
      m.box(ink, s * 5.6, 6.92, -4, 0.96, 0.26, 0.48)
      m.box(ivory, s * 5.6, 6.77, -4, 0.86, 0.08, 0.41)
      m.box(0xe83e2a, s * 7.67, 0.62, 3, 0.44, 0.9, 0.4)
      m.box(0xff6642, s * 7.67, 1.07, 3, 0.57, 0.18, 0.55)
    }
  }
  const city = new Group()
  city.add(m.mesh())
  if (!garden) {
    const car = vehicle(colors[n % colors.length]!, 'car')
    car.position.set((n % 2 ? 1 : -1) * 5.77, 0, -1.2)
    if (n % 2 === 0) car.rotation.y = Math.PI
    city.add(car)
    if (n % 3 === 1) {
      const person = actor('Pedestrian')
      person.position.set(n % 2 ? -8.1 : 8.1, 0.16, 1.1)
      person.rotation.y = Math.PI / 2
      city.add(person)
    }
  }
  return city
}

function smile(m: Model, x: number, y: number, z: number, size: number) {
  m.add(tube, yellow, x, y, z, size, 0.05, size, Math.PI / 2)
  for (const s of [-1, 1]) {
    m.box(ink, x + s * size * 0.16, y + 0.11 * size, z + 0.03, 0.07 * size, 0.19 * size, 0.03)
    m.box(ink, x + s * size * 0.11, y - 0.16 * size, z + 0.03, 0.25 * size, 0.062 * size, 0.03, 0.35 * s)
  }
}

export function junction() {
  const m = new Model()
  m.box(0x485474, 0, -0.11, 0, 20, 0.22, 20)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const a = (i - 7.5) * 0.84
      m.box(ivory, a, 0.014, s * 8.15, 0.52, 0.014, 2.38)
      m.box(ivory, s * 8.15, 0.014, a, 2.38, 0.014, 0.52)
    }
    for (const e of [-1, 1]) {
      const x = s * 8.92,
        z = e * 8.92
      m.box(0xdac6ae, s * 8.5, 0.075, e * 8.5, 3, 0.15, 3)
      m.box(ink, x, 2.33, z, 0.18, 4.66, 0.18)
      m.box(ink, x, 4.21, z, 0.78, 1.8, 0.78)
      for (let j = 0; j < 3; j++) {
        const color = [0xe63a30, 0x765040, 0x21e696][j]!
        m.add(tube, j === 0 ? 0x743c39 : color, x, 4.74 - j * 0.53, z, 0.42, 0.83, 0.42, Math.PI / 2)
        m.add(tube, j === 2 ? 0x275754 : color, x, 4.74 - j * 0.53, z, 0.42, 0.83, 0.42, 0, 0, Math.PI / 2)
      }
    }
  }
  return m.mesh()
}

export function cableCar() {
  const m = new Model()
  m.box(ink, 0, 0.4, 0, 8.8, 0.6, 2.48)
  m.box(0x991a27, 0, 1.08, 0, 8.65, 1.12, 2.39)
  m.box(yellow, 0, 1.56, 0, 8.79, 0.099, 2.44)
  m.box(ivory, 0, 0.73, 0, 8.78, 0.09, 2.46)
  m.box(0x226585, 0, 2.22, 0, 5.3, 1.24, 2.16)
  for (const s of [-1, 1]) {
    m.box(0x8c4122, s * 3.35, 1.67, 0, 1.4, 0.15, 2.16)
    for (let i = -4; i <= 4; i++) m.box(0xffcb70, i * 1.04, 2.23, s * 1.12, 0.13, 1.34, 0.14)
    for (const x of [-3, -2, 2, 3]) m.add(tube, ink, x, 0.4, s * 1.06, 0.77, 0.26, 0.77, Math.PI / 2)
    m.add(tube, ivory, s * 4.34, 1.25, 0, 0.46, 0.17, 0.46, 0, 0, Math.PI / 2)
    m.add(tube, yellow, 0, 1.14, s * 1.208, 0.69, 0.07, 0.69, Math.PI / 2)
    m.box(0xbe372b, 0, 1.14, s * 1.249, 0.14, 0.49, 0.02)
  }
  m.box(0xfbdb8a, 0, 2.96, 0, 9.24, 0.31, 2.82)
  m.box(0x82232d, 0, 3.18, 0, 9.34, 0.17, 2.94)
  m.box(0xcb6930, 0, 3.36, 0, 6.17, 0.23, 1.62)
  m.box(ink, 0, 3.53, 0, 6.42, 0.13, 1.81)
  return m.mesh()
}
export function cone() {
  const m = new Model()
  m.box(ink, 0, 0.08, 0, 0.74, 0.15, 0.74)
  m.add(new CylinderGeometry(0.06, 0.32, 0.88, 10), 0xff6224, 0, 0.58, 0, 1, 1, 1)
  m.add(tube, ivory, 0, 0.64, 0, 0.4, 0.14, 0.4)
  return m.mesh()
}
export function ballModel() {
  const m = new Model()
  m.add(ball, 0xff3d24, 0, 0.29, 0, 0.58, 0.58, 0.58)
  return m.mesh()
}
export function turnMark() {
  const m = new Model()
  for (const s of [-1, 1]) m.box(yellow, s * 0.49, 0.04, 0, 1.42, 0.035, 0.43, 0, -s * 0.69)
  return m.mesh()
}
