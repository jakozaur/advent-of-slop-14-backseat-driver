import { Group, Object3D, Vector3 } from 'three'
import { block, junction } from './models'
import { ground, grid, half, straight } from './route'

// Recycle a small set of streets as the taxi moves through the neighbourhood.
export class City extends Group {
  private streets = [false, true].map((cross) =>
    Array.from({ length: 3 }, (_, n) => {
      const road = new Group()
      for (let i = 0; i < 4; i++) {
        const lot = block(5 * n + i + 1, cross && (i === 0 || i === 3))
        lot.position.z = -half - 6 - i * 12
        road.add(lot)
      }
      return road
    }),
  )
  private plaza = junction()
  private placed = new Map<string, Object3D>()
  private center = ''
  signals(heading: number) {
    for (const obj of this.placed.values()) if (obj.matrixAutoUpdate) obj.rotation.y = heading
  }
  update(x: number, z: number) {
    const a = Math.round(x / grid),
      b = Math.round(z / grid)
    if (this.center === a + ',' + b) return
    this.center = a + ',' + b
    const active = new Set<string>()
    for (let i = a - 2; i <= a + 2; i++)
      for (let j = b - 2; j <= b + 2; j++) {
        const px = i * grid,
          pz = j * grid,
          y = ground(px, pz)
        for (const axis of [0, 1, 2]) {
          const key = [i, j, axis].join(',')
          active.add(key)
          if (this.placed.has(key)) continue
          const variant = Math.abs(13 * i + j * 7 + axis) % 3
          const obj = (axis === 2 ? this.plaza : this.streets[axis]![variant]!).clone()
          if (axis === 2) obj.position.set(px, y, pz)
          else {
            const grade = (ground(px + axis * grid, pz - (1 - axis) * grid) - y) / straight
            obj.matrixAutoUpdate = false
            obj.matrix.set(
              1 - axis,
              0,
              -axis,
              px,
              0,
              1,
              -grade,
              y - half * grade,
              axis,
              0,
              1 - axis,
              pz,
              0,
              0,
              0,
              1,
            )
            obj.matrixWorldNeedsUpdate = true
          }
          this.add(obj)
          this.placed.set(key, obj)
        }
      }
    for (const [key, obj] of this.placed)
      if (!active.has(key)) {
        this.remove(obj)
        this.placed.delete(key)
      }
  }
  cull(eye: Vector3, yaw: number) {
    const sx = Math.sin(yaw),
      sz = -Math.cos(yaw)
    for (const obj of this.placed.values()) {
      const m = obj.matrixWorld.elements
      const d = obj.matrixAutoUpdate ? 0 : 34
      const dx = m[12] - m[8] * d - eye.x,
        dz = m[14] - m[10] * d - eye.z
      const ahead = dx * sx + dz * sz
      const side = Math.abs(dx * sz - dz * sx)
      const reach = obj.matrixAutoUpdate ? 15 : 41
      obj.visible = ahead > -reach && dx * dx + dz * dz < 148 ** 2 && (side < reach + 24 || ahead < 75)
      if (!obj.matrixAutoUpdate && obj.visible) {
        const detailed = dx * dx + dz * dz < 75 ** 2
        for (const lot of obj.children)
          for (let i = 1; i < lot.children.length; i++) lot.children[i]!.visible = detailed
      }
    }
  }
}
