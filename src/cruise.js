import { Vector3 } from 'three'
import { Batch } from './graphics.js'
import { tr } from './i18n.js'
import { limit } from './sim.js'

export const duration = 160
const pi = Math.PI,
  rx = 128,
  rz = 148,
  ramp = 10

export function launch() {
  return sail(
    { kind: 'boat', index: -4, clock: 0, y: -0.35, eye: new Vector3(0.42, 1.41, -0.84), hold: false },
    0
  )
}
export function sail(v, dt) {
  if (!v.hold) v.clock = limit(v.clock + dt, 0, duration)
  // Integrate linear throttle ramps at departure and arrival.
  const t = v.clock,
    left = duration - t
  const arc =
    t < ramp
      ? (t * t) / (2 * ramp)
      : left < ramp
        ? duration - ramp - (left * left) / (2 * ramp)
        : t - ramp / 2
  const a = (2 * pi * arc) / (duration - ramp)
  const c = Math.cos(a),
    s = Math.sin(a)
  v.x = 360 - rx * c
  v.z = 10 + rz * s
  // Use the tangent without wrapping at pi. The deck stays level even when paused.
  v.yaw = pi + a + Math.atan2((rx - rz) * s * c, rz * c * c + rx * s * s)
  v.speed = (Math.min(t / ramp, left / ramp, 1) * Math.hypot(rx * s, rz * c) * 2 * pi) / (duration - ramp)
  v.arrived = t >= duration
  return v
}
export function sailingLabel(v, xr) {
  const t = v.clock
  const leg =
    t < 24
      ? tr('観覧車の桟橋')
      : t < 45
        ? tr('大橋の下へ')
        : t < 80
          ? tr('左に灯台')
          : t < 111
            ? tr('街の全景')
            : t < 129
              ? tr('大橋の下へ')
              : tr('ヨットハーバー')
  return (
    tr('遊覧船') +
    '　' +
    (v.arrived
      ? tr('一周したよ！')
      : leg + '　' + (v.hold ? tr('眺めを楽しもう') : Math.ceil(duration - t) + tr(' 秒'))) +
    '　' +
    (xr ? 'A' : 'F') +
    tr(' で降車')
  )
}
const ivory = 0xfff7e5,
  teak = 0xba8457,
  blue = 0x126782,
  white = 0xfcfdff,
  steel = 0xc2d0d2,
  rubber = 0x253039
const shape = [
  [1.99, 4.8],
  [2, -2.1],
  [1.86, -3.12],
  [1.49, -4.14],
  [0.94, -4.94],
  [0.34, -5.53],
  [0, -5.63]
]
export function excursionBoat(detail = false) {
  const b = new Batch()
  const point = (i, q, h = 0, k = 1) => [q * shape[i][0] * k, h, shape[i][1] * k]
  const rail = (a, z, h, r, c) => b.beam([a[0], h, a[2]], [z[0], h, z[2]], r, c, detail ? 8 : 4)
  for (const q of [-1, 1]) {
    const shell = (a, c, d, e, color) => (q > 0 ? b.quad(a, c, d, e, color) : b.quad(c, a, e, d, color))
    for (let i = 1; i < shape.length; i++) {
      const j = i - 1
      const strip = (y, h, s, t, c) =>
        shell(point(j, q, y, s), point(i, q, y, s), point(i, q, h, t), point(j, q, h, t), c)
      strip(-1.08, -0.49, 0.83, 1, blue)
      strip(-0.49, 0.29, 1, 1, white)
      strip(0.29, 0.35, 1, 1, blue)
      strip(0.35, 0.35, 1, 0.94, teak)
      strip(0.35, 0, 0.94, 0.94, ivory)
      shell(
        point(j, q, 0, 0.94),
        point(i, q, 0, 0.94),
        point(i === shape.length - 1 ? j : i, 0, 0, 0.94),
        point(j, 0, 0, 0.94),
        teak
      )
      if (detail) for (let v = 0; v < 4; v++) b.colors[b.colors.length - 1 - v * 4] = 8
      const a = point(i, q, 0, 0.97),
        z = point(j, q, 0, 0.97)
      rail(a, z, 0.9, 0.049, teak)
      if (detail) {
        rail(a, z, 0.55, 0.013, steel)
        rail(a, z, 0.71, 0.013, steel)
        rail(a, z, 0.85, 0.026, steel)
        rail(a, z, 0.348, 0.029, ivory)
      }
      b.beam([a[0], 0.34, a[2]], [a[0], 0.88, a[2]], 0.031, steel, 6)
    }
    for (let j = 0; j < 4; j++) b.box(q * 1.93, 0.34, -0.83 + j * 1.64, 0.056, 0.55, 0.055, steel)
  }
  b.box(0, -1, 4.77, 3.98, 1.35, 0.1, blue)
  b.box(0, 0, 3, 3.62, 2.28, 3.1, ivory)
  b.box(0, 1.17, 3, 3.66, 0.91, 3.17, 0x243e4a, detail ? 3 : 0)
  b.box(0, 2.28, 2.96, 3.93, 0.15, 3.52, blue)
  for (const s of [-1, 1]) b.box(s * 1.52, 1.16, 1.4, 0.081, 0.95, 0.12, white)
  b.box(0, 2.4, 3.81, 0.088, 1.35, 0.088, steel)
  b.box(0, 3.39, 3.81, 0.52, 0.21, 0.38, white)
  for (const q of [-1, 1]) {
    b.box(q * 1.75, 2.427, 2.03, 0.13, 0.106, 0.224, q === -1 ? 0xe63e34 : 0x34ce89, 5)
    if (detail) {
      for (let j = 0; j < 3; j++) b.box(q * 1.844, 1.152, 2.02 + j * 0.935, 0.062, 0.948, 0.067, ivory)
      b.box(q * 0.89, 2.14, 1.4, 1.64, 0.066, 0.117, steel)
      b.box(q * 0.89, 2.107, 1.391, 1.12, 0.034, 0.099, 0xffefd2, 5)
      b.beam([q * 0.638, 1.22, 1.334], [q * 0.83, 1.77, 1.334], 0.016, rubber, 5)
      b.beam([q * 0.66, 1.691, 1.33], [q * 1.248, 1.997, 1.33], 0.019, rubber, 5)
    }
  }
  if (!detail) return b
  // Seams are cut short to follow the narrowing foredeck.
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.153,
      a = Math.abs(x)
    const end =
      a < 0.3
        ? -5.49
        : a < 0.82
          ? -5.45 + (a - 0.3)
          : a < 1.38
            ? -4.89 + 1.61 * (a - 0.82)
            : -3.94 + (a - 1.38) * 3.09
    b.floor(x, 0.004, (end + 1.48) / 2, 0.008, 1.48 - end, 0x6b4733)
    for (let z = end + 1.1 + ((i + 12) % 3) * 0.73; z < 1.47; z += 2.63)
      b.floor(x + 0.074, 0.004, z, 0.143, 0.008, 0x785138)
  }
  b.floor(0, 0.006, -3.5, 0.93, 1.1, rubber)
  b.box(0, 0.008, -3.5, 0.88, 0.033, 1.05, ivory)
  b.box(0, 0.042, -3.49, 0.79, 0.014, 0.96, steel)
  for (const x of [-0.25, 0.25]) b.box(x, 0.053, -3.04, 0.14, 0.03, 0.064, rubber)
  for (const q of [-1, 1]) {
    b.box(q * 0.155, 0.058, -3.53, 0.023, 0.04, 0.045, rubber)
    b.box(q * 1.71, 0.36, -3.11, 0.33, 0.074, 0.26, steel)
    b.beam([q * 1.73, 0.39, -3.11], [q * 1.73, 0.52, -3.11], 0.061, rubber, 8)
    b.box(q * 1.73, 0.517, -3.11, 0.144, 0.047, 0.42, steel)
    b.box(q * 1.6, 0.008, -0.16, 0.41, 0.32, 2.83, ivory)
    b.box(q * 1.6, 0.328, -0.16, 0.486, 0.099, 2.83, blue, 6)
    for (let j = 0; j < 7; j++) b.box(q * 1.6, 0.425, 1.13 - 0.41 * j, 0.471, 0.024, 0.39, 0x26818a, 6)
    b.box(q * 1.331, 0.04, -0.11, 0.037, 0.24, 2.56, 0xd6c6ad)
    // Four bands of reflective tape on the life rings.
    const ring = (i) => [
      q * 1.78,
      0.88 + 0.36 * Math.cos((i * pi) / 16),
      -0.71 + 0.36 * Math.sin((i * pi) / 16)
    ]
    for (let j = 0; j < 32; j++) b.beam(ring(j), ring(j + 1), 0.077, j % 8 <= 1 ? ivory : 0xfe5a1c, 6)
    b.box(q * 1.82, 0.26, 0.433, 0.052, 0.81, 0.043, steel)
    b.box(q * 0.98, 1.14, 1.41, 0.071, 0.98, 0.06, white)
    b.box(q * 0.51, 0.01, 1.402, 0.071, 2.26, 0.06, white)
    b.box(q * 0.7, 0.07, 1.39, 0.15, 0.25, 0.04, blue)
  }
  b.box(0, 0.01, 1.398, 0.95, 2.19, 0.08, blue)
  b.box(0, 0.98, 1.341, 0.79, 1.08, 0.08, rubber)
  b.box(0, 1.025, 1.32, 0.68, 0.99, 0.093, 0x385566, 3)
  b.box(-0.33, 0.8, 1.301, 0.191, 0.036, 0.133, steel)
  b.box(0, 0.011, -4.89, 0.47, 0.091, 0.36, ivory)
  b.beam([0, 0.089, -4.89], [0, 0.49, -4.89], 0.058, steel, 10)
  b.box(0, 0.44, -4.89, 0.4, 0.08, 0.08, steel)
  // A short bow staff and a two-colour swallowtail.
  b.beam([0, 0.16, -5.47], [0, 1.55, -5.59], 0.024, steel, 8)
  b.box(0, 1.54, -5.59, 0.063, 0.065, 0.061, 0xffba45)
  for (let j = 0; j < 4; j++) {
    const flap = (u, y) => [0.116 * Math.sin(u * 3.8) + u * 0.22, 1.49 - y - 0.12 * u, -5.565 + 0.61 * u]
    let t = j / 4,
      n = t + 0.25
    for (const y of [0, 0.146])
      b.quad(
        flap(t, y),
        flap(n, y),
        flap(n, y + 0.146),
        flap(t, y + 0.146),
        j === 0 ? 0xf35427 : y ? blue : white
      )
  }
  return b
}
