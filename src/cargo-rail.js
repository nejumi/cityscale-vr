// A short cab at each end lets the same set reverse at a terminal. The two
// half-sets share one instanced mesh. Each carries one ribbed 20 ft container.
import { Batch } from './graphics.js'
import { trainPayload } from './freight.js'
const blue = 0x17546e,
  roof = 0xe3e6df,
  steel = 0x63747c,
  coal = 0x222f39,
  glass = 0x113547
const ochre = 0xffb73e
export function freightCar(far = false) {
  const b = new Batch()
  b.box(0, 0.52, 0, 2.63, 0.33, 11.9, steel)
  b.box(0, 0.86, -2.45, 2.44, 2.57, 6.08, 0xdb5643, far ? 1 : 7)
  b.box(0, 0.82, 1.44, 2.37, 2.44, 1.41, blue)
  b.box(0, 0.8, 3.93, 2.76, 1.19, 3.61, blue)
  b.box(0, 1.98, 3.79, 2.64, 1.145, 3.29, glass)
  b.box(0, 3.1, 3.85, 2.74, 0.34, 3.47, roof)
  b.box(0, 1.53, 3.95, 2.78, 0.27, 3.63, ochre)
  if (far) return b
  // Sloped glass and a raked nose above the coupler.
  for (const [lo, hi, a, d, w, u, col] of [
    [0.37, 0.84, 5.89, 5.99, 1.25, 1.31, coal],
    [0.84, 1.51, 5.99, 5.99, 1.31, 1.37, roof],
    [1.51, 1.83, 5.99, 5.89, 1.37, 1.37, ochre],
    [1.83, 2.04, 5.89, 5.84, 1.37, 1.34, blue],
    [2.04, 3.19, 5.84, 5.47, 1.34, 1.31, glass],
    [3.19, 3.4, 5.47, 5.39, 1.31, 1.29, blue]
  ]) {
    b.quad([-w, lo, a], [w, lo, a], [u, hi, d], [-u, hi, d], col)
    for (let s of [-1, 1]) b.quad([s * w, lo, a], [s * w, lo, 5.2], [s * u, hi, 5.2], [s * u, hi, d], col)
  }
  for (const q of [-1, 1]) {
    b.box(0, 0.13, q * 4.12, 2.18, 0.54, 2.23, coal)
    b.box(0, 0.24, q * 5.99, 0.37, 0.32, 0.28, steel)
    b.box(0, 0.63, q * 5.66, 2.44, 0.24, 0.16, coal)
    b.box(q * 1.24, 0.71, -2.38, 0.11, 0.17, 6.78, ochre)
    b.box(q * 0.91, 1.04, 5.994, 0.68, 0.38, 0.067, coal)
    b.wall(q * 0.91, 1.124, 6.034, 0.49, 0.179, 0, 0xfff6d0, 6)
    for (const z of [2.17, 3.02, 4.21, 5.36]) b.box(q * 1.32, 1.91, z, 0.083, 1.29, 0.12, roof)
    b.box(q * 1.38, 0.81, 2.61, 0.053, 2.39, 0.91, blue)
    b.wall(q * 1.42, 1.99, 2.61, 0.69, 0.87, (q * Math.PI) / 2, glass)
    b.wall(q * 1.41, 1.53, 2.61, 0.96, 0.26, (q * Math.PI) / 2, ochre)
    for (let i = 0; i < 6; i++) b.wall(q * 1.19, 1.83 + i * 0.18, 1.42, 1.13, 0.092, (q * Math.PI) / 2, coal)
    if (q === 1)
      for (let i = -1; i < 2; i++)
        b.beam([q * 1.26 * i, 1.93, 5.91], [q * 1.24 * i, 3.19, 5.49], 0.049, coal, 4)
    for (let z of [-5.16, -3.23, 3.05, 5.12]) {
      b.box(q * 1.12, 0.026, z, 0.18, 0.49, 0.62, coal)
      b.box(q * 1.18, 0.15, z, 0.19, 0.23, 0.31, steel)
    }
  }
  b.box(0, 3.43, 3.31, 1.34, 0.17, 1.59, steel)
  for (let i = 0; i < 5; i++) b.floor(0, 3.61, 2.86 + i * 0.19, 1.19, 0.069, roof)
  for (let j = 0; j < 9; j++) b.floor(0, 3.44, -5.29 + j * 0.69, 2.32, 0.08, 0x953c32)
  return b
}

// Share the visual timetable with passenger trains. A freight working takes
// one whole round trip, including the empty return or onward connection.
// Loading a segment at two depots does not reserve two visual trainsets.
export function assignCargo(lines, s) {
  for (const line of lines) {
    let load = 0
    for (const stop of line.stops) load = Math.max(load, s.tracks[stop.index].freight || 0)
    line.freight = Math.ceil(load / trainPayload)
  }
}
export function cargoRun(line, lap, frequency) {
  if (!line.freight) return false
  const total = frequency + line.freight
  return (lap * line.freight) % total < line.freight
}
