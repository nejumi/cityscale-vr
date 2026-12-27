import { deskMedal } from './medal.js'
import { laurels } from './gold-crest.js'
import { plinth } from './diorama.js'
import { Batch } from './graphics.js'
import { L, rand } from './sim.js'
const pi = Math.PI,
  white = 0xffffff,
  iron = 0x425562,
  cream = 0xeee7dc,
  slate = 0x53616c,
  grey = 0xb7bec2,
  coal = 0x263441
const oak = 0xc09773,
  porcelain = 0xfdf4e3,
  gold = 0xd4a85b,
  brass = 0x967752
export function hall(b, obs, tree) {
  function wall(x, z, w, d, col = porcelain, k = 0, h = 4.36) {
    b.box(x, 0.08, z, w, h, d, col, k, Math.max(1, w / 3), 1)
    obs(x, z, w, d, h)
  }
  function pot(x, z) {
    b.beam([x, 0.08, z], [x, 0.69, z], 0.27, cream, 12, 0.38)
    tree(b, x, z, 1.98, 0.37, 0.68)
  }
  function seat(x, z) {
    b.box(x, 0.12, z, 2.8, 0.49, 0.9, 0x396363, 62)
    b.box(x, 0.54, z + 0.37, 2.8, 0.56, 0.21, 0x244850, 62)
    for (let q of [-1, 1]) b.box(x + q * 1.34, 0.1, z, 0.22, 0.7, 0.88, 0x2f5558, 62)
    obs(x, z, 2.8, 0.9, 1)
  }
  b.floor(0, 0.082, 0, 19, 18, porcelain, 7, 3.4)
  wall(9.4, 0, 0.31, 18)
  wall(-9.4, 0, 0.31, 18)
  // Lobby front, open entry, slatted oak vestibule and glassless garden windows.
  for (let q of [-1, 1]) {
    wall(5.72 * q, 8.9, 7.47, 0.22)
    b.wall(5.72 * q, 0.1, 9.02, 7.42, 4.2, 0, white, 11, 1, 0.27)
    b.wall(5.72 * q, 0.1, 8.77, 7.42, 4.2, pi, 0xdfbe95, 6, 2, 1)
    wall(2.09 * q, 8.74, 0.28, 0.68, slate)
    b.box(q * 6.8, 0.1, 10.62, 0.64, 4.4, 0.64, porcelain)
    obs(q * 6.8, 10.62, 0.64, 0.64, 4)
    pot(q * 3.5, 10.3)
  }
  b.box(0, 3.48, 9.46, 11, 0.56, 3.25, oak, 6)
  b.box(0, 4.19, 0, 20.4, 0.38, 20.6, porcelain)
  b.box(0, 4.57, -1, 17.8, 12.3, 15.8, 0xfff8ed, 11, 1, 1, grey)
  for (let i = -4; i <= 4; i++) b.box(i * 2.09, 4.57, 7, 0.31, 12.5, 0.48, porcelain)
  for (let i = 0; i < 4; i++) b.box(0, 7.55 + 3.08 * i, -1, 18.7, 0.29, 16.5, porcelain)
  b.box(0, 16.95, -1, 19.6, 0.94, 16.8, porcelain)
  b.box(0, 17.9, -2, 9, 2.8, 7, grey)
  b.box(0, 17.93, -2, 9.3, 0.12, 7.3, slate)
  b.box(0, 4.4, 10.68, 7.92, 2, 0.49, iron)
  b.wall(0, 4.42, 10.94, 7.86, 1.97, 0, white, 40)
  // Office entry is left of reception, passage along the west wall.
  wall(-8.32, -0.6, 1.95, 0.24, oak, 6)
  wall(2.66, -0.6, 13.31, 0.24, oak, 6)
  b.box(-5.64, 3.31, -0.6, 3.6, 1.04, 0.27, oak, 6)
  b.box(-5.62, 0.07, -0.5, 2.84, 0.025, 2.5, 0x486966)

  b.box(0.36, 0.09, 1.58, 6.4, 1.06, 1.17, 0xf3c899, 6, 3, 1)
  b.box(0.36, 1.15, 1.58, 6.59, 0.109, 1.33, cream)
  b.box(0.36, 0.28, 2.18, 6.42, 0.062, 0.035, brass)
  obs(0.36, 1.6, 6.55, 1.4, 1.3)
  for (let x of [-1.91, 2.4]) {
    b.box(x, 1.27, 1.44, 0.09, 0.23, 0.08, iron)
    b.box(x, 1.46, 1.5, 0.76, 0.45, 0.09, coal)
  }
  pot(-8.3, 1.44)
  pot(8.1, 0.53)
  plinth(b, obs)
  seat(6.81, 6.97)
  seat(-5.6, 6.7)
  wall(0, -8.9, 18.86, 0.24, oak, 6, 0.71)
  for (let x of [-9, -6, -3, 0, 3, 6, 9]) wall(x, -8.88, 0.145, 0.26, slate)
  b.box(0, 3.64, -8.9, 19, 0.56, 0.25, slate)
  b.floor(0, 0.092, -4.69, 11.3, 6.84, 0x33535d)
  b.floor(0, 0.096, -4.69, 10.95, 6.54, 0xa28555)
  b.floor(0, 0.102, -4.69, 10.86, 6.45, 0x305962)
  b.box(0.5, 0.11, -5.09, 3.8, 0.69, 1.36, 0x966541, 6, 2, 1)
  b.box(0.5, 0.8, -5.09, 4, 0.115, 1.48, 0xad7f54, 6, 2, 1)
  obs(0.5, -5.09, 4, 1.55, 1)
  b.floor(0.5, 0.919, -5.09, 4, 1.48, 0xca9968, 6, 1.65)
  wall(8.81, -4, 0.67, 5.5, 0x8e6749, 6, 3.52)
  pot(8.16, -7.48)
  pot(-8.2, -7.6)
  seat(2.4, -1.68)
}
export function officeFurniture(hall, mat, award = '', goldCity = false) {
  const b = new Batch()
  b.move(hall.x * L, hall.z * L)
  desk(b)
  if (award) deskMedal(b, award)
  if (goldCity) laurels(b)
  lobby(b)
  for (let i of [-1, 1]) {
    b.box(i * 9.18, 0.1, 0, 0.1, 0.22, 17.9, 0x956242)
    b.box(i * 9.18, 3.92, 0, 0.12, 0.19, 17.9, 0x935742)
  }
  for (let i = 0; i < 18; i++) b.box(-8.6 + i * 1.01, 4.03, -4.65, 0.071, 0.12, 8.1, 0xb38a66)
  for (let i = 0; i < 12; i++) b.box(-3.96 + i * 0.72, 1.69, -0.775, 0.07, 2.4, 0.075, 0x986b49)
  b.box(-2.156, 1.054, -0.854, 2.53, 2.415, 0.18, iron)
  b.box(5.72, 1.024, -0.788, 5.04, 2.57, 0.142, iron)
  b.box(9.19, 0.785, 3.52, 0.11, 3.19, 4.06, iron)
  // Books are seen from the west. Keep the spines and two covers
  // instead of six hidden faces for each volume.
  for (let z of [-6.78, -4.97, -3.1, -1.23]) b.box(8.27, 0.13, z, 0.37, 3.57, 0.082, 0x805537, 6)
  b.box(8.34, 0.1, -4, 0.41, 0.37, 5.6, 0x8f6244, 6)
  b.box(8.34, 3.653, -4, 0.48, 0.076, 5.6, 0xbf925e, 6)
  for (let i = 0; i < 5; i++) {
    b.box(8.36, 0.35 + i * 0.64, -4, 0.36, 0.065, 5.5, 0xbb8e62)
    for (let r = 0; r < 3; r++) {
      let z = -6.725 + 1.857 * r
      for (let j = 0; j < 12; j++) {
        const k = r * 15 + j,
          l = 0.078 + rand(i, k, 3) * 0.109,
          h = 0.29 + rand(i, k, 4) * 0.254
        if (z + l > -5.052 + 1.857 * r) break
        const x = 8.122 + rand(i, k, 5) * 0.078,
          y = 0.417 + i * 0.64
        const col = [iron, 0xb58252, 0xa53f33, 0x315243, cream, 0x323c4b, 0x72513a][
          Math.floor(rand(i, k, 8) * 7)
        ]
        b.wall(x, y, z + l / 2, l - 0.005, h, -pi / 2, col)
        b.wall(x + 0.137, y, z + l, 0.274, h, 0, col)
        b.floor(x + 0.137, y + h, z + l / 2, 0.274, l - 0.005, cream)
        if (j % 3 !== 0)
          b.wall(
            x - 0.001,
            y + h * 0.69,
            z + l / 2,
            l * 0.73,
            0.034,
            -pi / 2,
            col === cream ? iron : gold,
            61
          )
        z += l
      }
    }
  }
  for (let x of [-6, 0, 6]) for (let z of [-6, -3, 1, 4, 7]) b.box(x, 4.12, z, 3.46, 0.066, 0.23, 0xffedc2, 5)
  for (let x of [-7.25, 5.92])
    for (let i = 0; i < 3; i++) {
      b.beam([x + i * 0.46, 4.26, 3.47], [x + i * 0.46, 2.75 + 0.37 * (i % 2), 3.47], 0.018, coal)
      b.beam(
        [x + i * 0.46, 2.6 + 0.37 * (i % 2), 3.47],
        [x + i * 0.46, 2.91 + 0.37 * (i % 2), 3.47],
        0.26,
        gold,
        10,
        0.08
      )
    }
  const mesh = b.cityMesh(mat)
  mesh.name = 'City Hall furnishings'
  mesh.userData.award = award
  mesh.userData.goldCity = goldCity
  return mesh
}
function desk(b) {
  b.box(0.39, 1.122, -4.94, 1.055, 0.603, 0.078, coal)
  b.box(0.39, 0.921, -4.888, 0.447, 0.035, 0.322, iron)
  b.box(0.39, 0.952, -4.94, 0.073, 0.26, 0.024, gold, 61)
  // Leather blotter, gold edge and a low keyboard on the mayor's side.
  b.floor(0.47, 0.921, -5.32, 1.4, 0.741, 0x1d343c)
  b.floor(0.47, 0.922, -5.32, 1.358, 0.705, 0xcaa967)
  b.floor(0.47, 0.923, -5.32, 1.35, 0.697, 0x2e535b, 62, 0.29)
  b.box(0.396, 0.924, -5.47, 0.501, 0.024, 0.191, 0x131c27)
  b.box(0.396, 0.945, -5.47, 0.495, 0.007, 0.186, 0x303c46)
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 15; i++) {
      if (row === 0 && i > 4 && i < 10) continue
      const space = row === 0 && i === 4
      const x = space ? 0.396 : 0.396 + (i - 7) * 0.032,
        z = -5.538 + row * 0.034
      const w = space ? 0.19 : 0.028
      b.wall(x, 0.952, z - 0.014, w, 0.009, pi, 0x16222e)
      b.floor(x, 0.961, z, w, 0.028, row === 4 && i === 14 ? 0x56a799 : 0x596975)
      if (!space) b.floor(x, 0.9615, z, 0.009, 0.0019, cream)
    }
  // Mouse profile has a curved, tapered top.
  const rim = (i, j) => {
    const a = (i * pi) / 8,
      t = (j * pi) / 8
    return [
      0.012 + 0.041 * Math.cos(a) * Math.cos(t),
      0.928 + 0.044 * Math.sin(t),
      -5.465 + 0.066 * Math.sin(a) * Math.cos(t)
    ]
  }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 4; j++) b.quad(rim(i, j), rim(i, j + 1), rim(i + 1, j + 1), rim(i + 1, j), cream)
  b.box(0.012, 0.964, -5.444, 0.007, 0.008, 0.029, iron)
  // The lamp is built from concentric rings of enamel and brass.
  const X = 1.68,
    Z = -4.754
  b.beam([1.91, 0.919, Z], [1.91, 0.956, Z], 0.159, brass, 18, 0.138)
  b.beam([1.91, 0.956, Z], [1.91, 1.01, Z], 0.14, gold, 18, 0.039)
  b.beam([1.91, 1.005, Z], [1.91, 1.55, Z], 0.015, gold, 8)
  b.beam([1.91, 1.55, Z], [X, 1.55, Z], 0.016, gold, 8)
  b.beam([X, 1.33, Z], [X, 1.364, Z], 0.189, gold, 18, 0.192)
  b.beam([X, 1.364, Z], [X, 1.535, Z], 0.192, 0x126356, 18, 0.129)
  b.beam([X, 1.535, Z], [X, 1.578, Z], 0.129, 0x185346, 18, 0.034)
  b.beam([X, 1.575, Z], [X, 1.596, Z], 0.039, gold, 12, 0.034)
  disc(b, X, 1.335, Z, 0.18, 0xffefb6, 5)
  b.beam([X - 0.121, 1.34, Z], [X - 0.121, 1.13, Z], 0.003, gold)
  b.beam([X - 0.121, 1.138, Z], [X - 0.121, 1.112, Z], 0.013, brass)
  // Cabinet reveal and fine vertical fluting around the city plaque.
  b.box(0.5, 0.123, -4.403, 3.75, 0.03, 0.05, gold, 61)
  for (let j = 0; j < 48; j++) {
    b.wall(-1.31 + j * 0.077, 0.158, -4.407, 0.041, 0.623, 0, 0x73462d)
    b.wall(-1.331 + j * 0.077, 0.158, -4.405, 0.007, 0.623, 0, 0xbc8354)
  }
  b.box(0.54, 0.352, -4.371, 1.24, 0.281, 0.057, coal)
  b.box(0.5, 0.78, -5.09, 3.922, 0.057, 1.451, 0x4c3425)
  b.box(0.5, 0.813, -5.09, 3.943, 0.018, 1.465, gold, 61)
  // Budget folder, a city seal and a pen.
  b.box(1.481, 0.92, -5.389, 0.465, 0.025, 0.565, 0x8f4035)
  b.box(1.476, 0.946, -5.39, 0.418, 0.011, 0.533, 0xfff8db)
  b.floor(1.48, 0.958, -5.203, 0.318, 0.026, 0x31545c)
  for (let j = 0; j < 6; j++) {
    b.floor(1.533, 0.958, -5.268 - j * 0.046, 0.172 - (j % 2) * 0.05, 0.007, slate)
    b.floor(1.357, 0.958, -5.268 - j * 0.046, 0.071, 0.007, slate)
  }
  disc(b, 1.351, 0.9582, -5.567, 0.043, 0xb44838)
  disc(b, 1.351, 0.9584, -5.567, 0.032, 0xffefd9)
  b.floor(1.351, 0.959, -5.567, 0.034, 0.012, 0xb44838)
  b.beam([1.839, 0.929, -5.491], [1.896, 0.929, -5.242], 0.011, coal, 8)
  b.beam([1.839, 0.929, -5.491], [1.833, 0.929, -5.516], 0.011, gold, 8, 0.002)
  b.beam([1.871, 0.929, -5.355], [1.874, 0.929, -5.345], 0.012, gold, 8)
  for (let j = 0; j < 4; j++) {
    const x = -1.062 + j * 0.017,
      y = 0.923 + j * 0.069,
      z = -4.776
    const hue = [0x223951, 0xb39256, 0x4b7067, 0x8b4337][j]
    b.box(x, y, z, 0.459, 0.072, 0.354, hue)
    b.box(x + 0.016, y + 0.009, z, 0.437, 0.055, 0.359, 0xfceac4)
    b.box(x - 0.224, y + 0.031, z, 0.016, 0.01, 0.255, gold, 61)
  }
  b.floor(-1.011, 1.202, -4.776, 0.253, 0.014, gold)
  b.floor(-1.011, 1.202, -4.812, 0.163, 0.009, gold)
  // Porcelain cup with a loop handle.
  const cx = -0.39,
    cz = -5.186
  disc(b, cx, 0.923, cz, 0.147, 0x35474c)
  b.beam([cx, 0.923, cz], [cx, 1.086, cz], 0.077, cream, 20, 0.093)
  disc(b, cx, 1.086, cz, 0.093, cream)
  disc(b, cx, 1.087, cz, 0.081, 0x502f20)
  for (let i = 0; i < 10; i++) {
    const rim = (a) => [
      cx - 0.075 - 0.073 * Math.sin((a * pi) / 10),
      1.009 + 0.051 * Math.cos((a * pi) / 10),
      cz
    ]
    b.beam(rim(i), rim(i + 1), 0.009, cream)
  }
  armchair(b)
}
function disc(b, x, y, z, r, col, k = 0) {
  for (let i = 0; i < 18; i++) {
    const p = (j) => [x + r * Math.sin((j * pi) / 9), y, z + r * Math.cos((j * pi) / 9)]
    b.quad([x, y, z], p(i), p(i + 1), p(i + 1), col, k)
  }
}
function armchair(b) {
  const x = 0.45,
    z = -6.57
  const leather = 0x594034
  b.beam([x, 0.228, z], [x, 0.514, z], 0.061, iron, 10)
  for (let j = 0; j < 5; j++) {
    const a = j * pi * 0.4,
      px = x + 0.41 * Math.cos(a),
      pz = z + 0.41 * Math.sin(a)
    b.beam([x, 0.276, z], [px, 0.199, pz], 0.042, brass, 6, 0.029)
    b.box(px, 0.107, pz, 0.072, 0.09, 0.08, coal)
  }
  b.box(x, 0.455, z, 0.798, 0.123, 0.716, leather, 62)
  b.box(x, 0.562, z, 0.804, 0.026, 0.729, 0x815e48, 62)
  b.box(x, 0.586, z, 0.799, 0.051, 0.724, 0x694639, 62)
  b.box(x, 0.497, z - 0.37, 0.797, 0.914, 0.133, leather, 62)
  for (let j = 0; j < 6; j++) {
    b.box(x, 0.604 + j * 0.126, z - 0.286, 0.706, 0.117, 0.056, 0x664b38, 62)
  }
  for (let q of [-1, 1]) {
    b.box(x + q * 0.403, 0.474, z, 0.033, 0.322, 0.429, brass, 61)
    b.box(x + q * 0.408, 0.781, z, 0.105, 0.062, 0.553, leather, 62)
  }
}
function lobby(b) {
  b.box(0.36, 0.367, 2.2, 2.57, 0.713, 0.044, iron)

  for (let i = 0; i < 18; i++) b.box(4.35 + i * 0.28, 0.1, -0.4, 0.081, 4.12, 0.18, 0x8b694b)
  for (let q of [-1, 1]) {
    for (let i = 0; i < 18; i++)
      b.wall(0.36 + q * (1.42 + i * 0.101), 0.388, 2.171, 0.038, 0.711, 0, 0x906544)
    // Stepped trim on the entry and the office portal.
    b.box(-5.658 + q * 1.622, 0.086, -0.478, 0.078, 3.24, 0.074, brass, 61)
    b.box(q * 1.96, 0.086, 8.495, 0.043, 3.53, 0.067, gold, 61)
    if (q > 0) b.box(0.36, 1.099, 1.576, 6.51, 0.032, 1.215, iron)
    if (q > 0) b.box(0.36, 1.129, 1.576, 6.506, 0.024, 1.209, 0xffefb4, 5)
    const x = q < 0 ? -1.91 : 2.4
    b.box(x, 1.266, 1.438, 0.38, 0.024, 0.248, 0x263746)
    b.wall(x, 1.622, 1.546, 0.18, 0.026, 0, 0x65838d)
    b.box(x, 1.26, 1.143, 0.56, 0.022, 0.206, iron)
    for (let j = 0; j < 5; j++) b.floor(x, 1.284, 1.064 + j * 0.041, 0.505, 0.026, slate)
    const swatch = q > 0 ? 0x327176 : 0x9b4835
    for (let j = 0; j < 3; j++) {
      const y = 1.261 + j * 0.062
      b.box(0.36 + q * 0.996, y, 1.799, 0.487, 0.06, 0.331, swatch)
      b.box(0.36 + q * 0.996, y + 0.006, 1.808, 0.458, 0.043, 0.319, cream)
    }
  }
  // A reception bell with a gilded cap.
  const x = 0.36,
    z = 1.962
  b.beam([x, 1.264, z], [x, 1.293, z], 0.132, iron, 14, 0.124)
  b.beam([x, 1.29, z], [x, 1.367, z], 0.117, gold, 18, 0.078)
  b.beam([x, 1.364, z], [x, 1.384, z], 0.079, gold, 18, 0.011)
  b.beam([x, 1.384, z], [x, 1.401, z], 0.012, brass)
  b.beam([x, 1.399, z], [x, 1.414, z], 0.031, iron, 12)
  disc(b, x, 1.414, z, 0.031, iron)
}
