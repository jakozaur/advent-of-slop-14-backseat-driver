export const lane = 2.15,
  half = 10,
  straight = 48,
  grid = straight + 2 * half
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
const quarter = Math.PI / 2

// Heights meet on flat plazas. Streets interpolate between successive hills.
function hill(i: number) {
  return 6.1 * Math.cos(i * 1.72) + 2 * Math.sin(i * 0.72)
}
function elevation(u: number) {
  const n = Math.floor(u / grid)
  return hill(n) + (hill(n + 1) - hill(n)) * clamp((u - n * grid - half) / straight)
}
export const ground = (x: number, z: number) => elevation(x) + elevation(z)

// Each entry gives the warning, crash remark, and the deadline and warning distance in metres.
export const incidents = {
  corner: ['Too fast!', '“I thought the speed limit was a suggestion.”', 48, 31],
  bin: ['Runaway bin!', '“Trash day was yesterday!”', 31, 24],
  waymo: ['Wrong lane!', '“We both said you go first.”', 36, 29],
  pod: ['Stalled Zoox!', '“Apparently we’re parking here too.”', 39, 31],
  artist: ['Sticker ambush!', '“There’s a smiley face on my lidar.”', 49, 24],
  cart: ['Give them room!', '“I missed the entire shopping cart.”', 51, 34],
  dog: ['Loose dog!', '“I thought the corgi was a speed bump.”', 27, 23],
  bike: ['Bike swerving!', '“Recalculating the bike lane.”', 35, 24],
  tram: ['Cable car!', '“I heard the bell. I thought it was lunch.”', 57, 31],
  cat: ['Cat on the hood!', '“That cat had the right of way. All nine times.”', 28, 21],
} as const
export type Incident = keyof typeof incidents
export type Turn = -1 | 0 | 1
type Stop = [Incident | null, Turn]
const opening: Stop[] = [
  [null, 0],
  ['corner', -1],
  ['bin', 0],
  [null, 1],
  ['waymo', 0],
  ['tram', 0],
  [null, -1],
  ['pod', 1],
  ['dog', 0],
  ['cart', 0],
  [null, 0],
  ['artist', 0],
  ['bike', -1],
  [null, 1],
  ['cat', 0],
]
export function nextDeck(first: boolean): Stop[] {
  if (first) return opening.slice()
  const keys = Object.keys(incidents) as Incident[]
  const deck: Stop[] = []
  while (keys.length) {
    const [key] = keys.splice(Math.floor(Math.random() * keys.length), 1)
    const bend = Math.random() < 0.5 ? -1 : 1
    const turn = key === 'corner' || (incidents[key!][2] < 41 && Math.random() < 0.46) ? bend : 0
    deck.push([key!, turn])
    if (keys.length % 3 === 1) deck.push([null, Math.random() < 0.65 ? bend : 0])
  }
  // Keep the first warning clear of the mic calibration on a fresh ride.
  const firstKey = deck[0]?.[0]
  if (firstKey) {
    const [, , deadline, warning] = incidents[firstKey]
    if (deadline - warning < 13) deck.unshift([null, 1])
  }
  return deck
}

// Leg coordinates start just beyond the last crosswalk. Positive heading turns right.
export class Leg {
  kind: Incident | null
  turn: Turn
  radius: number
  length: number
  start: number
  deadline: number
  constructor(
    public x: number,
    public z: number,
    public heading: number,
    stop: Stop,
    difficulty: number,
  ) {
    ;[this.kind, this.turn] = stop
    this.radius = half - lane * this.turn
    this.length = straight + (this.turn ? quarter * this.radius : 2 * half)
    const spec = this.kind ? incidents[this.kind] : null
    this.deadline = spec?.[2] ?? Infinity
    this.start = this.deadline - (spec?.[3] ?? 0) + difficulty * 3
  }
  next(stop: Stop, difficulty: number) {
    const angle = this.heading + this.turn * quarter
    return new Leg(
      Math.round(this.x + Math.sin(angle) * grid),
      Math.round(this.z - Math.cos(angle) * grid),
      angle,
      stop,
      difficulty,
    )
  }
  point(s: number, offset = 0) {
    const angle = this.turn ? clamp((s - straight) / (this.length - straight)) * quarter : 0
    const side = lane + this.turn * this.radius * (1 - Math.cos(angle))
    const forward = this.turn && s > straight ? -half + this.radius * Math.sin(angle) : s - straight - half
    const yaw = this.heading + this.turn * angle
    const x = this.x + Math.cos(this.heading) * side + Math.sin(this.heading) * forward + Math.cos(yaw) * offset
    const z = this.z + Math.sin(this.heading) * side - Math.cos(this.heading) * forward + Math.sin(yaw) * offset
    return { x, z, y: ground(x, z), yaw }
  }
}
