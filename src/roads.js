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
  b.floor(0, 0, 0, 24, 24, paving, 2, 3.4)
  b.floor(0, 0.036, 0, 10, 10, asphalt, 1, 7)
  for (const [i, [dx, dz]] of dirs.entries()) {
    if (!ends[i]) continue
    const s = (u, v, w, d, col, y = 0.066, k = 0, scale = 7) =>
      b.floor(u * dx - v * dz, y, u * dz + v * dx, dx ? w : d, dx ? d : w, col, k, scale)
    const post = (u, v, y, w, h, d, col, k = 0) =>
      b.box(u * dx - v * dz, y, u * dz + v * dx, dx ? w : d, h, dx ? d : w, col, k)
    const sign = (u, v, y, w, h, k) =>
      b.wall(u * dx - v * dz, y, u * dz + v * dx, w, h, Math.atan2(dx, dz), 0xffffff, k)
    s(8.5, 0, 7, 10, asphalt, 0.036, 1)
    for (const side of [-1, 1]) {
      s(8.5, 4.54 * side, 7, 0.13, 0xdedfd8)
      s(8.5, 5.12 * side, 7, 0.23, 0xd7d4cf, 0.075)
      if (turn) s(6.78, 5.5 * side, 2.45, 0.47, 0xf8c555, 0.081, 19, 0.12)
      else s(8.5, 6.3 * side, 7, 0.3, 0xeab653, 0.061, 19, 0.148)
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
  if (!turn && (ends[0] || ends[1])) {
    const horiz = ends[0]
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
      5
    )
  }
}
