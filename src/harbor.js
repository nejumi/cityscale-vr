import { rand } from './sim.js'

const white = 0xfffcf3,
  silver = 0xcdd8d9,
  blue = 0x285168,
  red = 0xd64838
const pi = Math.PI
export const towers = [-178, 69]
export const supports = [-545, -457, -369, -282, 188, 274, 365, 454, 545]
const height = (z) => 18.75 * Math.min(1, (645 - Math.abs(z)) / 345)
export function crossing(b) {
  b.move(352, 0)
  // The deck rises out of two causeways. The navigation spans are clear underneath.
  for (const sign of [-1, 1]) {
    b.box(0, -2, sign * 969, 56, 1.87, 700, 0x9d9f94, 0, 1, 1, 0x80936f)
    b.floor(0, 0, sign * 978, 18, 666, 0x56606b)
    const z = 645 * sign
    for (let i = 0; i < 4; i++) {
      const x = sign * (rand(i, 13) * 55 + 37)
      b.beam(
        [x, -3, z + sign * (79 + 86 * i)],
        [x + 11, 10 + rand(i, 87) * 55, z + sign * (95 + 86 * i)],
        90,
        0x678375,
        9,
        7
      )
    }
  }
  for (const [a, z] of [
    [-645, -300],
    [-300, 300],
    [300, 645]
  ]) {
    const y = height(a),
      h = height(z)
    const strip = (x, u, w, v, c) => b.quad([x, y + u, a], [x, h + u, z], [w, h + v, z], [w, y + v, a], c)
    strip(-9, 0, 9, 0, 0x56606b)
    strip(-8.8, -3.6, 8.8, -3.6, 0x6c7e88)
    strip(-0.28, 0.02, 0.28, 0.02, white)
    for (const s of [-1, 1]) {
      const x = 9 * s
      strip(x, -3.6, x, 0.9, silver)
      strip(x, 0.9, x - 0.42 * s, 0.9, white)
      strip(x - 0.42 * s, 0.9, x - 0.42 * s, 0, silver)
      strip(x + 0.05 * s, -1.28, x + 0.05 * s, -0.8, 0x4c8187)
      strip(x - 0.1 * s, -3.6, x - 0.1 * s, -0.3, blue)
      strip(x - 1 * s, 0.03, x - 1.21 * s, 0.03, white)
    }
  }
  for (const z of supports) {
    const h = height(z)
    b.box(0, h - 4.85, z, 16, 1.3, 4.65, silver)
    b.box(0, -2, z, 10.5, h - 2.79, 3.85, 0xa1b3b8)
    b.box(0, -2, z, 13, 3, 6, 0x677d80)
  }
  for (const z of towers) {
    b.box(0, -2, z, 30, 4, 14, 0x7e8f93)
    b.box(0, 2, z, 28, 1.2, 12, silver)
    b.box(0, 14, z, 23, 1.5, 6, silver)
    b.box(0, 89, z, 10, 3, 3, white)
    for (const q of [-1, 1]) {
      b.beam([q * 11.94, 3, z], [q * 3.75, 100, z], 3.15, white, 4, 1.97)
      b.box(q * 3.75, 100, z, 0.81, 1.02, 0.81, red, 5)
      for (let s of [-1, 1])
        for (let j = 1; j <= 11; j++)
          b.beam(
            [q * (4 + 0.17 * j), 99 - j * 2, z],
            [q * 8.7, 18.88, z + s * (j * 9.65 + 9)],
            0.19,
            white,
            4
          )
    }
  }
}

export const beacon = [423, 102]
function lighthouse(b, tree, close) {
  b.move(...beacon)
  // A low breakwater, two keepers' cottages and a striped navigation light.
  b.beam([0, -3, 0], [0, 2, 0], 21, 0x776f65, 14, 15.3)
  b.beam([0, 2, 0], [0, 2.38, 0], 15.3, 0x83a365, 14, 14.67)
  if (close)
    for (let i = 0; i < 21; i++) {
      const a = (i * 2 * pi) / 21,
        x = 17.6 * Math.cos(a),
        z = 17.6 * Math.sin(a)
      b.beam(
        [x, -1.9, z],
        [x + rand(i, 38) * 2, rand(i, 68) * 2, z - 0.82],
        2.85,
        i % 2 ? 0x827e72 : 0x8b8680,
        5,
        1.57
      )
    }
  for (const q of [-1, 1]) {
    b.box(q * 8, 2.29, -3, 5, 3.24, 7, white, 0, 1, 1, blue)
    for (const s of [-1, 1])
      b.quad(
        [q * 8 + s * 2.9, 5.53, -6.92],
        [q * 8 + s * 2.9, 5.53, 0.92],
        [q * 8, 6.84, 0.92],
        [q * 8, 6.84, -6.92],
        red
      )
    b.wall(8 * q, 3.44, 0.51, 3.6, 1.29, 0, blue)
    for (let i = 0; i < 4; i++)
      tree(b, q * (7 + i * 1.48), 4.51 + rand(q, i) * 3, 4.5 + rand(82, i) * 4, rand(q, 56 + i), 2.3)
  }
  for (const [y, h, r, t, c] of [
    [2, 3.3, 4.87, 4.87, silver],
    [3.3, 11, 4.15, 3.58, white],
    [11, 16, 3.58, 3.2, red],
    [16, 21, 3.2, 2.83, white],
    [21, 26, 2.83, 2.45, red],
    [26, 27.5, 2.45, 3.3, white],
    [27.5, 28, 3.3, 3.3, blue],
    [28, 31, 1.95, 1.95, 0xffdd77],
    [31, 32.9, 2.51, 0.12, red]
  ])
    b.beam([0, y, 0], [0, h, 0], r, c, close ? 12 : 7, t)
  if (!close) return
  for (let i = 0; i < 10; i++) {
    const point = (a, r, y) => [Math.cos(pi * 0.2 * a) * r, y, Math.sin(pi * 0.2 * a) * r]
    b.beam(point(i, 1.98, 28), point(i, 1.98, 31), 0.12, blue, 3)
    b.beam(point(i, 3, 28), point(i, 3, 29.05), 0.06, blue, 3)
    b.beam(point(i, 3, 29.05), point(i + 1, 3, 29.05), 0.07, blue, 3)
  }
  for (let j = 0; j < 5; j++) b.box(0, 4.97 + j * 4.6, 3.98 - j * 0.34, 0.89, 1.6, 0.29, blue)
  b.beam([0, 32.6, 0], [0, 36.1, 0], 0.086, blue, 4)
}
export const berths = Array.from({ length: 20 }, (_, i) => [
  237 + 11 * (i % 4),
  -114 - 12 * Math.floor(i / 4)
])
export const inshore = Array.from({ length: 10 }, (_, i) => [
  194 + 16 * (i % 2),
  -51 - 12 * Math.floor(i / 2)
])
function sloop(b, x, z, i, close) {
  b.move(x, z)
  const paint = [0x10486e, 0x318b9c, 0xcb4b3d, 0x396981, 0x284963][i % 5]
  if (!close) {
    b.box(0, -1.42, 0, 2.74, 0.97, 7.8, white)
    b.box(0, -0.44, -0.12, 1.74, 0.98, 3.17, blue, 0, 1, 1, silver)
    b.wall(0, 0.53, 0.2, 0.162, 9.6, pi / 2, silver)
    b.wall(0, 0.53, 0.2, 0.162, 9.6, 0, silver)
    if (i % 5 === 2) b.quad([0, 1, -3.44], [0, 1, 0.2], [0, 9.73, 0.2], [0, 9.73, 0.2], white)
    return
  }
  // Three chines. Keep the hull and deck in one fixed mesh per harbour.
  const shape = [
    [0, 5.1],
    [1.34, 2],
    [1.58, -1],
    [1.12, -4],
    [-1.12, -4],
    [-1.58, -1],
    [-1.34, 2]
  ]
  const point = (i, y, k = 1) => [shape[i][0] * k, y, shape[i][1] * k]
  for (let n = 0; n < 7; n++) {
    const j = (n + 1) % 7
    b.quad(point(n, -1.44, 0.72), point(j, -1.44, 0.72), point(j, -0.69), point(n, -0.69), paint)
    b.quad(point(n, -0.69), point(j, -0.69), point(j, -0.43), point(n, -0.43), white)
  }
  for (let k = 0; k < 3; k++)
    b.quad(point(k, -0.43), point(k + 1, -0.43), point(6 - k, -0.43), point((7 - k) % 7, -0.43), silver)
  b.box(0, -0.43, -0.21, 1.9, 0.62, 3.6, white)
  b.box(0, 0.09, -0.24, 1.94, 0.35, 3.12, blue)
  b.box(0, 0.44, -0.21, 2.02, 0.13, 3.43, white)
  const h = 7.7 + rand(i, 39) * 4.3
  b.box(0, 0.57, 0.21, 0.096, h, 0.096, silver)
  b.box(0, 1.36, -1.36, 0.15, 0.15, 3.28, paint)
  b.quad([0, h, 0.23], [0, h, 0.99], [0, h - 0.47, 0.79], [0, h - 0.38, 0.23], red)
  if (i % 5 === 2) {
    for (let j = 0; j < 4; j++) {
      const p = (u, t) => [
        Math.sin(u * pi) * 0.73 * (1 - t),
        1.55 + t * (h - 1.31),
        0.12 - 3.34 * u * (1 - t)
      ]
      for (const k of [0, 0.37])
        b.quad(
          p(j / 4, k),
          p((j + 1) / 4, k),
          p((j + 1) / 4, k ? k + 0.63 : 0.37),
          p(j / 4, k ? k + 0.63 : 0.37),
          k ? white : paint
        )
    }
  }
}
export function harbor(b, tree, close) {
  lighthouse(b, tree, close)
  for (const [i, [x, z]] of [...berths, ...inshore].entries()) sloop(b, x, z, i, close)
  b.move(0, 0)
  const dock = (x, z, w, d) => b.box(x, -1.46, z, w, 0.87, d, 0x66594e, 0, 1, 1, 0xc1986e)
  dock(252, -172, 49, 2.85)
  dock(195.4, -106, 31.4, 2.61)
  for (const [x, z] of [
    [242.5, -140],
    [264.5, -140],
    [202, -74]
  ]) {
    dock(x, z, 2.41, 63.4)
    if (close)
      for (let j = -2; j <= 2; j++) {
        const t = z + 12 * j + 7
        dock(x, t, x === 202 ? 20 : 16, 0.85)
        b.box(x, -1.52, t, 0.34, 2.92, 0.34, 0x605950)
        b.box(x, 1.23, t, 0.36, 0.28, 0.36, white)
      }
  }
  // Floating quay below the wheel and a sloping walkway to its side.
  b.box(226, -1.59, 10, 7.16, 0.95, 16, 0x554e46, 0, 1, 1, 0xba8861)
  if (!close) return
  for (let i = -5; i <= 5; i++) b.floor(225.95, -0.637, 10 + i * 1.4, 7, 0.045, 0x87604a)
  for (const z of [3.35, 16.65]) {
    b.box(228, -1.65, z, 0.4, 2.75, 0.4, blue)
    b.box(228, 1, z, 0.42, 0.19, 0.42, white)
    b.box(229.59, -1.4, z, 0.25, 1, 0.95, 0x2d393c)
  }
  b.quad([222, 0.21, 6], [222, 0.21, 9], [227, -0.62, 9], [227, -0.62, 6], silver)
  for (const z of [6, 9]) {
    b.beam([222, 1, z], [227, 0.17, z], 0.054, silver)
    for (let i = 0; i < 6; i++) b.box(222 + i, 0.205 - 0.166 * i, z, 0.076, 0.82, 0.076, silver)
  }
  b.move(0, 0)
}
