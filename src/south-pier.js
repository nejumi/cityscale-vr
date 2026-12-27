// South Pier. All fixed surfaces share the city's material, light and shadow pass.
// World units are metres. The quay meets the existing road on its western edge.
import { Batch } from './graphics.js'
import { rand } from './sim.js'

const steel = 0x44515b,
  black = 0x262e37,
  white = 0xfcfcf0,
  fog = 0xcdd3d6,
  glass = 0x184261,
  orange = 0xe14e31,
  rail = 0xffc554,
  blue = 0x1b5067
const colors = [0xb9382b, 0x3e747e, 0xea842f, 0x285385, 0xb5c4c6, 0x185a61, 0x983f39, 0x375f8e, 0x00958d]
export function container(b, x, y, z, col, long = false) {
  b.box(x, y, z, 2.44, 2.57, long ? 12.17 : 6.08, col, 63, 1, 1, col)
}

function coaster(b, detail) {
  b.move(230, 231)
  // Flared bow, parallel mid-body and transom. Each section is z, half
  // beam at the weather deck, and half beam below the water line.
  const hull = [
    [-53, 0, 0],
    [-51, 2.71, 1.65],
    [-45, 6.31, 4.82],
    [-39, 8.53, 7.21],
    [-30, 9.81, 9.19],
    [-23, 10, 9.58],
    [33, 10, 9.58],
    [41, 9.56, 8.3],
    [46, 7.65, 6.32],
    [47, 5.94, 5.14]
  ]
  const stripe = (s, h, i, q = 0) => [s * (h[2] + (h[1] - h[2]) * ((i + 2.3) / 7.3) + q), i, h[0]]
  for (let j = 1; j < hull.length; j++) {
    const a = hull[j - 1],
      d = hull[j]
    if (!detail) b.quad([-a[1], 5, a[0]], [-d[1], 5, d[0]], [d[1], 5, d[0]], [a[1], 5, a[0]], 0x506879)
    for (const s of [-1, 1]) {
      for (const [u, v, c] of detail
        ? [
            [0.51, 0.63, 0x52b9c2],
            [4.58, 4.76, white],
            [5, 5.49, blue]
          ]
        : [
            [-2.3, -0.15, 0x963329],
            [-0.15, 5, 0x163853]
          ]) {
        const q = detail ? 0.04 : 0
        const p = [stripe(s, a, u, q), stripe(s, d, u, q), stripe(s, d, v, q), stripe(s, a, v, q)]
        if (s > 0) p.reverse()
        b.quad(...p, c)
      }
    }
  }
  if (!detail) {
    b.wall(0, -2.1, 47, 11.88, 7.1, 0, 0x163853)
    // Inset rows leave a clear working bay beneath the loading spreader.
    for (let g = 0; g < 5; g++)
      for (let k = -3; k <= 3; k++) {
        const z = [-29, -16, 6.4, 13, 19.6][g],
          h = g < 2 ? 1 + (rand(k, 32 + g) > 0.27) : 1 + (rand(k, 62 + g) > 0.39)
        for (let n = 0; n < h; n++)
          container(
            b,
            k * 2.55,
            5 + n * 2.595,
            z,
            colors[Math.floor(rand(g - 4 * n, k + 1) * colors.length)],
            g < 2
          )
      }
    // Bridge, accommodation block, funnel and foredeck
    b.box(0, 5, 32, 14, 9.01, 9.2, white)
    b.box(0, 13.9, 29.84, 19, 2.82, 6.86, white)
    b.box(0, 14.8, 29.76, 19.07, 1.25, 6.83, glass)
    b.box(0, 16.7, 29.84, 19.44, 0.39, 7.01, white)
    b.box(0, 5, 40, 5.9, 10.5, 4.23, orange)
    b.box(0, 15.5, 40, 6, 1.36, 4.33, black)
    b.box(0, 5, -40.55, 12, 0.6, 6.92, blue)
    b.box(0, 5.58, -42.15, 0.23, 8.37, 0.23, white)
    b.box(0, 17, 29.86, 0.4, 6.69, 0.4, white)
    b.box(0, 21.47, 29.86, 6, 0.27, 0.27, white)
    return
  }
  for (let i = -4; i <= 4; i++) b.box(i * 2.06, 14.72, 26.32, 0.19, 1.55, 0.26, white)
  for (let y of [7.12, 9.8, 12.16]) {
    b.box(0, y - 0.51, 32, 14.43, 0.17, 9.5, white)
    for (let s of [-1, 1]) {
      for (let i = 0; i < 4; i++) b.wall(s * 7.016, y, 28.92 + i * 1.95, 1.13, 0.84, (s * Math.PI) / 2, glass)
      for (let i = -2; i <= 2; i++) b.wall(i * 2.37, y, 27.35, 1.47, 0.84, Math.PI, glass)
    }
  }
  for (let s of [-1, 1]) {
    b.box(s * 9.55, 14.01, 29.73, 0.12, 2.79, 0.22, white)
    b.box(s * 8.34, 7.28, 32.08, 1.64, 1.62, 5.45, 0xff612c)
    b.box(s * 8.34, 8.85, 32.08, 1.38, 0.5, 4.54, orange)
    for (let i of [-1, 1]) b.beam([s * 7, 11, 32 + i * 3.14], [s * 8.47, 8, 32 + i * 3.04], 0.144, white, 4)
    b.box(s * 1.43, 16.42, 40, 0.85, 1.71, 1.12, black)
    b.box(s * 8.6, 17, 30, 0.085, 2.75, 0.085, white)
    b.box(s * 8.6, 19.6, 30, 0.2, 0.25, 0.2, s > 0 ? 0x43f8c1 : 0xff5a4e, 5)
    for (let z = -28; z <= 30; z += 4) b.box(9.92 * s, 5.4, z, 0.08, 0.66, 0.08, white)
    b.box(9.92 * s, 6, -0.29, 0.074, 0.07, 61, white)
    for (let i = 0; i < 6; i++)
      b.wall(s * 10.023, 3.23, 26 + i * 1.24, 0.61, 0.56, (s * Math.PI) / 2, 0x091e2c)
    b.beam([s * 4.15, 17, 30], [0, 22, 30], 0.06, fog, 3)
    b.beam([s * 5.5, 5.59, -39], [0, 12, -42], 0.034, steel, 3)
    b.box(s * 5.25, 5.4, -41, 0.86, 1.49, 1.42, black)
  }
  for (let [y, w] of [
    [19.4, 4],
    [23.6, 2.56]
  ])
    b.box(0, y, 29.88, w, 0.32, 0.41, white)
  b.box(0, 13.7, -42.15, 0.23, 0.32, 0.24, 0xfff6c3, 5)
}

// The crane has a clear span above the staging lanes. Longitudinal beams
// sit either side of the spreader so the working cables never pass through them.
function gantry(b, detail) {
  b.move(0, 226)
  for (const s of [-1, 1]) {
    if (!detail) {
      for (const x of [191, 214]) {
        b.box(x, 0.27, 9.8 * s, 2.3, 1.25, 5.4, steel)
        b.beam([x, 1, 9.8 * s], [x, 27, 4.1 * s], 1.38, orange, 4, 1.08)
        if (s < 0) b.beam([x, 6, 8.75 * s], [x === 191 ? 207 : 198, 20, 5.8 * s], 0.63, orange, 4)
        else b.beam([x, 18, 6.01], [x === 191 ? 198 : 207, 26, 4.1], 0.59, orange, 4)
        b.box(x, 15, 6.6 * s, 2.75, 2.32, 1.62, orange)
      }
      if (s < 0) b.box(202.5, 14.97, 6.6 * s, 23, 2.42, 1.19, orange)
      b.box(211, 26, 4.1 * s, 71.6, 1.53, 1.23, orange)
      b.box(211, 27.48, 4.1 * s, 71.74, 0.29, 1.42, white)
      b.beam([214, 27, 4.1 * s], [212, 45, 3.19 * s], 1.15, orange, 4, 0.76)
      b.beam([191, 27, 4.1 * s], [212, 44.7, 3.19 * s], 0.67, orange, 4)
      for (let x of [177, 230, 245]) b.beam([212, 44.92, 3.21 * s], [x, 27.74, 4.1 * s], 0.129, steel, 4)
    } else {
      for (let x = 176; x <= 246; x += 5) b.box(x, 27.74, 4.71 * s, 0.071, 0.94, 0.075, white)
      b.box(211, 28.61, 4.71 * s, 70, 0.07, 0.075, white)
      b.box(211, 25.87, 4.72 * s, 71.4, 0.19, 0.27, black)
      for (const x of [191, 214]) {
        for (let w = -2; w <= 2; w += 1) b.box(x, 0.01, 9.8 * s + w, 0.77, 0.55, 0.66, black)
        b.box(x, 1.47, 9.8 * s, 2.52, 0.35, 5.52, rail)
        b.box(x, 11, 7.34 * s, 2.37, 0.6, 2.46, white)
        b.box(x, 25.24, 5.13 * s, 2, 0.45, 1.56, steel)
        b.box(x, 25.09, 5.13 * s, 1.79, 0.17, 1.43, 0xfff8c2, 5)
      }
      for (let i = 0; i < 5; i++) b.box(178.6 + i * 1.43, 29.69, 4.723 * s, 0.97, 1.09, 0.07, glass)
      for (let i = 0; i < 4; i++) b.box(238.45 + i * 2.02, 25.97, 4.753 * s, 1.04, 1.52, 0.13, white)
      b.box(212, 45.61, 3.29 * s, 0.33, 0.32, 0.33, 0xff614a, 5)
    }
  }
  if (!detail) {
    b.box(212, 44.13, 0, 1.58, 1.51, 8.06, orange)
    b.box(181.45, 27.69, 0, 8.4, 3.95, 9.38, white)
    b.box(181.45, 31.57, 0, 8.7, 0.32, 9.6, orange)
    b.box(246.49, 25.89, 0, 0.61, 1.83, 8.48, white)
    for (let x of [191, 214]) {
      b.box(x, 0.01, 6, 0.51, 0.17, 96, steel)
      b.box(x, 14.96, 0, 1.75, 2.45, 13, orange)
    }
    // Cantilevered control room with a view across the working bay.
    b.box(216, 26.18, 15, 1.45, 1.29, 24, orange)
    b.box(216, 21.5, 26, 4.43, 0.32, 3.57, rail)
    b.box(216, 21.79, 27.72, 4.3, 4.57, 0.16, orange)
    for (const s of [-1, 1]) b.box(216 + 2.02 * s, 21.79, 24.34, 0.18, 4.53, 0.18, rail)
  } else {
    for (let x of [191, 214]) {
      for (let q of [-1, 1]) {
        b.box(x + q * 0.18, 0.17, 6, 0.085, 0.04, 95.87, fog)
        b.floor(x + q * 1.85, 0.056, 6, 0.13, 94, rail)
      }
    }
    for (let i = 0; i < 3; i++) b.box(181.45, 31.88, -2.4 + i * 2.4, 4, 0.94, 1.35, fog)
    b.box(181.45, 24.28, 0, 5.28, 1.75, 6.89, steel)
    b.box(216, 26.07, 25.7, 4.62, 0.34, 4.18, orange)
    b.box(216, 21.83, 24.27, 4.2, 0.49, 0.18, steel)
    b.box(216, 22.3, 24.27, 4.27, 0.094, 0.21, rail)
    b.box(216, 21.72, 26.88, 1.26, 1.12, 1.05, black)
    for (const q of [-1, 1]) {
      b.beam([216 + q * 1.04, 23.37, 22.43], [216 + q * 1.04, 26.27, 24.46], 0.04, steel, 4)
      b.box(216 + q * 2.08, 21.68, 26.04, 0.14, 0.69, 3.42, steel)
      b.box(216 + q * 2.08, 22.35, 26.04, 0.17, 0.082, 3.45, rail)
      b.box(216 + q * 1.22, 21.72, 25.24, 0.67, 0.76, 0.94, steel)
      b.box(216 + q * 1.22, 22.46, 25.22, 0.69, 0.07, 0.93, fog)
      b.box(216 + q * 1.22, 22.5, 25.22, 0.075, 0.35, 0.075, black)
      b.box(216 + q * 1.22, 22.82, 25.22, 0.128, 0.135, 0.143, orange)
    }
  }
}

function apron(b, detail) {
  b.move(0, 0)
  if (!detail) {
    b.box(186.5, -2.8, 233, 61, 2.785, 106, 0x929b9e, 56)
    b.floor(186.5, 0.019, 233, 61, 106, 0xbfbfc2, 1, 8.3)
    // Stacks of common 20 ft and 40 ft boxes.
    for (const [x, z, rows, cols] of [
      [166, 209, 4, 3],
      [179, 212, 3, 4],
      [166, 258, 7, 4],
      [202, 260, 5, 3],
      [201, 197, 5, 2]
    ]) {
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          const count = 1 + Math.floor(rand(i + x, j + z) * 2.41)
          const long = rows === 7
          for (let h = 0; h < count; h++)
            container(
              b,
              x + (i - (rows - 1) / 2) * 2.59,
              0.024 + h * 2.6,
              z + (j - (cols - 1) / 2) * (long ? 12.6 : 6.58),
              colors[Math.floor(rand(2 * i + x, j * 4 + h) * colors.length)],
              long
            )
        }
    }
    // Engineering office, customs canopy and night lights.
    b.box(178.65, 0.01, 184.97, 17.6, 5.94, 8.82, 0xccd1ca, 13, 1, 0.53, 0x567285)
    b.box(178.65, 5.95, 185.48, 18.41, 0.34, 10.24, blue)
    b.box(178.65, 3.59, 189.45, 7.15, 1.78, 0.28, steel)
    b.wall(178.65, 3.59, 189.607, 7.15, 1.78, 0, white, 64)
    for (let x of [158, 185, 216])
      for (let z of [181.1, 284.8]) {
        b.box(x, 0, z, 0.23, 15, 0.23, steel)
        b.box(x, 14.75, z, 1.93, 0.8, 0.37, steel)
        b.box(x, 14.84, z + (z < 200 ? 0.22 : -0.22), 1.75, 0.58, 0.046, 0xfff4bf, 5)
      }
    return
  }
  for (const z of [180.28, 285.72]) {
    b.box(186.5, 0.026, z, 60.9, 0.27, 0.4, steel)
    b.box(186.5, 1.17, z, 60.9, 0.083, 0.096, fog)
    for (let i = 0; i < 60; i += 4) b.box(157 + i, 0.29, z, 0.105, 0.91, 0.09, fog)
  }
  for (let z = 183; z < 285; z += 9.8) {
    b.box(217.54, -1.54, z, 1.07, 1.69, 2.12, black)
    b.box(216.62, 0.025, z, 1.27, 0.24, 1.59, steel)
    b.box(216.62, 0.23, z, 0.42, 0.69, 0.42, black)
    b.box(216.62, 0.86, z, 0.68, 0.21, 1.18, rail)
  }
  b.box(216.82, 0.03, 233, 0.27, 0.17, 105, rail)
  for (let [a, c] of [
    [196, -1],
    [261, 1]
  ]) {
    b.beam([216.6, 0.63, a], [221.15, 5.68, a + c * 6], 0.097, 0xcac6b2, 4)
    b.beam([216.6, 0.63, a], [222, 5.68, a + c * 8], 0.077, 0xd5cca6, 4)
  }
  for (let x of [161, 171, 188]) {
    b.floor(x, 0.043, 193.42, 0.13, 6.81, white)
    b.floor(x, 0.043, 231.11, 0.13, 8.72, white)
  }
  for (let x of [184.31, 189.12]) b.floor(x, 0.047, 238, 0.16, 91.34, white)
  for (let z = 192; z < 282; z += 4.91) b.floor(186.72, 0.046, z, 0.14, 2.43, white)
  for (let x = 158; x <= 184; x += 4.56) {
    b.floor(x, 0.043, 191.27, 2.2, 0.14, rail)
    b.floor(x, 0.043, 195.56, 2.2, 0.14, rail)
  }
  for (let x of [199.5, 204, 208.5]) {
    b.floor(x, 0.045, 226, 3.33, 7.96, white)
    b.floor(x, 0.052, 226, 3, 7.61, steel)
  }
  for (let x of [168.87, 184.38]) b.box(x, 0, 192.41, 0.23, 3.63, 0.23, blue)
  b.box(176.64, 3.16, 191.04, 15.83, 0.29, 3.48, white)
  for (let x of [170.42, 183.71]) b.box(x, 0.028, 189.44, 1.57, 2.61, 0.15, glass)
}

export function terminal(mat) {
  const b = new Batch()
  for (const part of [apron, coaster, gantry]) part(b, false)
  const far = b.index.length
  for (const part of [apron, coaster, gantry]) part(b, true)
  const near = b.index.length,
    mesh = b.cityMesh(mat)
  return {
    mesh,
    range(close) {
      mesh.geometry.setDrawRange(0, close ? near : far)
    }
  }
}

// Visitor paths along the dock. Keep the working area and crane rails separate.
export function dockPath(x, z) {
  if (x < 155.56 || x > 189.82 || z < 181 || z > 284.9) return false
  if (x < 156.6 && z > 203.34) return false
  if (z < 190 && x > 169 && x < 188) return false
  if (x < 175.37 && z > 232) return false
  if (x < 183.6 && z > 198.58 && z < 225.68) {
    if (x > 174 || (x > 160.2 && x < 171.65 && z > 198.8 && z < 219.28)) return false
  }
  if (Math.abs(z - 192.4) < 0.44 && (Math.abs(x - 168.87) < 0.44 || Math.abs(x - 184.38) < 0.44)) return false
  return true
}
