// Every road approach uses the same local coordinates. u points away from
// the junction, v is the left lane for incoming traffic in Japan.
import { at, dirs, xmin } from './sim.js'
export const stopLine = 8.72
export const signalHalf = 13
export const green = 10
export const amber = 2
export function signalTime(x, z, eastWest, clock) {
  const t = clock + x * 3 + z * 5 + (eastWest ? 0 : signalHalf)
  return t - signalHalf * 2 * Math.floor(t / (signalHalf * 2))
}
export function signalPhase(x, z, eastWest, clock) {
  const phase = signalTime(x, z, eastWest, clock)
  return phase < green ? 0 : phase < green + amber ? 1 : 2
}
export function approaches(c, { x, z }) {
  return dirs.map(([dx, dz]) => at(c, x + dx, z + dz)?.t === 'road' || (x === xmin && z === 0 && dx === -1))
}
const iron = 0x425562,
  asphalt = 0xbcbfc5,
  paving = 0xefece6,
  white = 0xf1eee2
export function road(b, c, a, tree, rnd) {
  const ends = approaches(c, a)
  const turn = ends.some((v, i) => v && ends[(i + 1) % 4])
  const lights = ends.filter(Boolean).length >= 3
  // Keep one orientation for both the surface and its distant replacement.
  const axis = turn ? 2 : ends[0] || ends[2] ? 0 : 1
  b.floor(0, 0, 0, 24, 24, paving, 76 + axis, 3.4)
  b.floor(0, 0.036, 0, 10, 10, asphalt, 73 + axis, 7)
  for (const [i, [dx, dz]] of dirs.entries()) {
    if (!ends[i]) continue
    const s = (u, v, w, d, col, y = 0.066, k = 0, scale = 7) =>
      b.floor(u * dx - v * dz, y, u * dz + v * dx, dx ? w : d, dx ? d : w, col, k, scale)
    const post = (u, v, y, w, h, d, col, k = 0) =>
      b.box(u * dx - v * dz, y, u * dz + v * dx, dx ? w : d, h, dx ? d : w, col, k)
    const sign = (u, v, y, w, h, k) =>
      b.wall(u * dx - v * dz, y, u * dz + v * dx, w, h, Math.atan2(dx, dz), 0xffffff, k)
    s(8.5, 0, 7, 10, asphalt, 0.036, 73 + axis)
    for (const side of [-1, 1]) {
      s(8.5, 4.54 * side, 7, 0.13, 0xdedfd8)
      s(8.5, 5.12 * side, 7, 0.23, 0xd7d4cf, 0.075)
      if (turn) s(6.78, 5.5 * side, 2.45, 0.47, 0xf8c555, 0.081, 19, 0.12)
      else s(8.5, 6.3 * side, 7, 0.3, 0xeab653, 0.061, 19, 0.148)
    }
    if (a.arterial) {
      // Painted guidance on the incoming lane. Leave crossings and stop bars clear.
      const run = turn ? 2.85 : 6.91,
        x = 12 - run / 2
      s(x, 2.32, run, 3.69, 0x518fa9, 0.053, 73 + axis, 4)
      s(x + 0.19, 2.32, 1.6, 0.18, white, 0.076)
      const p = (u, v) => [dx * u - dz * v, 0.077, dz * u + dx * v]
      b.quad(p(x - 0.85, 2.32), p(x - 0.14, 2.79), p(x - 0.31, 2.32), p(x - 0.14, 1.85), white)
      for (let j = 0; j < (turn ? 2 : 5); j++) s(11.35 - j * 1.4, 0.54, 0.74, 0.1, white, 0.076)
    }
    s(10.3, 0, 2.9, 0.115, 0xf3c775)
    if (turn) {
      // One masked surface replaces thirteen individual zebra stripes.
      b.quad(
        ...[
          [-4.615, 8.005],
          [4.615, 8.005],
          [4.615, 5.555],
          [-4.615, 5.555]
        ].map(([v, u]) => [u * dx + v * dz, 0.064, u * dz - v * dx]),
        white,
        18,
        13,
        1
      )
      s(stopLine, 2.25, 0.31, 4.38, white)
    } else {
      s(5.1, 0, 2.85, 0.115, 0xf3c775)
      s(0, 4.54, 10, 0.14, white)
      s(0, 6.3, 10, 0.3, 0xeab653, 0.061, 19, 0.148)
    }
    if (lights) {
      // Mounted across the box to remain visible at the stop line.
      post(-5.9, 5.94, 0, 0.19, 5.74, 0.19, iron)
      post(-5.9, 3.86, 5.39, 0.135, 0.132, 4.22, iron)
      post(-5.9, 2.35, 4.85, 0.355, 0.61, 1.796, 0x384553)
      sign(-5.708, 2.35, 4.86, 1.754, 0.586, 9)
      s(-5.622, 2.35, 0.286, 1.805, 0x242c36, 5.455)
      if (!a.station && i === 1) sign(-5.755, 5.02, 3.63, 2.86, 0.71, 52)
    }
  }
  if (!turn && ends.some(Boolean)) {
    const horiz = axis === 0
    for (const q of [-1, 1]) {
      const x = (horiz ? 7.15 : 9.65) * q,
        z = (horiz ? 9.65 : 7.15) * q
      b.floor(x, 0.047, z, 1.85, 1.8, 0x9c9587)
      b.floor(x, 0.06, z, 1.58, 1.53, 0x60794e, 3, 3)
      tree(b, x, z, 5.3 + rnd(a.x, a.z, q) * 3, rnd(a.x, a.z, q), 0.06)
    }
    const x = horiz ? -5 : -5.64,
      z = horiz ? 5.64 : -5
    b.box(x, 0, z, 0.15, 6.5, 0.15, iron)
    b.box(
      x + (horiz ? 0 : 0.6),
      6.3,
      z - (horiz ? 0.6 : 0),
      horiz ? 0.28 : 1.45,
      0.18,
      horiz ? 1.45 : 0.28,
      0xffedd1,
      5,
      1,
      1,
      iron,
      5
    )
  }
  return axis
}

// Orient the platform, waiting seats, timetable and curb markings toward
// the road actually chosen for service. Only the canopy columns are solid.
export function shelter(b, stop, street, obs) {
  const dx = street ? street.x - stop.x : 0,
    dz = street ? street.z - stop.z : 1
  const angle = Math.atan2(dx, dz)
  const x = (u, v) => u * dx + v * dz,
    z = (u, v) => u * dz - v * dx
  const box = (v, u, y, w, d, h, t, k = 0) => b.box(x(u, v), y, z(u, v), dx ? d : w, h, dx ? w : d, t, k)
  const floor = (v, u, y, w, d, t, k = 0) => b.floor(x(u, v), y, z(u, v), dx ? d : w, dx ? w : d, t, k, 0.12)
  const face = (v, u, y, w, h, t, k = 0) => b.wall(x(u, v), y, z(u, v), w, h, angle, t, k)
  const solid = (v, u, w, d) => obs(x(u, v), z(u, v), dx ? d : w, dx ? w : d, 2.7)
  const teal = 0x126c75,
    silver = 0x99acb4,
    gold = 0xffc159
  floor(0, 10.06, 0.092, 5.69, 3.83, 0xe0dbce, 2)
  box(0, 10.13, 3.05, 6.15, 3.48, 0.17, teal)
  box(0, 10.13, 3.22, 6.25, 3.57, 0.087, silver)
  for (const q of [-1, 1]) {
    box(2.63 * q, 8.78, 0.06, 0.133, 0.136, 3, iron)
    box(2.63 * q, 10.1, 2.898, 0.099, 3.44, 0.16, iron)
    solid(2.63 * q, 8.78, 0.12, 0.12)
  }
  box(0, 8.78, 2.27, 5.23, 0.11, 0.12, iron)
  box(-0.69, 9.27, 0.49, 3.34, 0.53, 0.108, teal)
  box(-0.69, 9.03, 0.64, 3.36, 0.106, 0.447, teal)
  for (const q of [-1, 1]) box(-0.69 + 1.32 * q, 9.28, 0.09, 0.13, 0.38, 0.44, iron)
  solid(-0.69, 9.25, 3.34, 0.59)
  box(1.76, 8.87, 0.932, 1.62, 0.149, 1.235, iron)
  face(1.76, 8.955, 0.97, 1.52, 1.16, white, 55)
  box(-0.43, 11.78, 2.52, 3.86, 0.174, 0.565, teal)
  face(-0.43, 11.875, 2.565, 3.57, 0.46, white, 47)
  box(-0.52, 10.61, 3.014, 3.4, 0.19, 0.046, 0xffe4b9, 5)
  if (!street) return
  floor(0, 18.59, 0.082, 11.5, 0.43, gold)
  for (let j = -5; j <= 5; j++) floor(j, 19.23, 0.092, 0.67, 0.136, gold)
  floor(2.92, 14.01, 0.079, 0.35, 6.8, 0xf0b934, 19)
  const v = 4.34
  box(v, 18.16, 0.065, 0.089, 0.075, 2.61, iron)
  box(v, 18.16, 1.87, 0.594, 0.127, 0.857, teal)
  face(v, 18.232, 1.882, 0.58, 0.832, white, 53)
  b.wall(x(18.088, v), 1.882, z(18.088, v), 0.58, 0.832, angle + Math.PI, white, 53)
  box(v, 18.16, 1.001, 0.986, 0.148, 0.757, iron)
  face(v, 18.246, 1.03, 0.917, 0.698, white, 55)
  b.wall(x(18.074, v), 1.03, z(18.074, v), 0.917, 0.698, angle + Math.PI, white, 55)
}
