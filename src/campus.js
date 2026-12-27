// Shared civic footprint. The doorway rotates toward the adjoining street,
// while both skyline levels and the lobby diorama use the same roof profile.
const ivory = 0xf5f0df,
  pearl = 0xf2f8f6,
  slate = 0x294759,
  iron = 0x203645,
  oak = 0xb2774c
const sea = 0x128a8a,
  copper = 0xa15c43,
  honey = 0xffdd8e
// Keep fittings at the end of the district index buffer. Changing the draw
// range then drops them together without uploading another buffer.
function detail(b, build) {
  const all = b.index
  b.index = b.fittings ??= []
  build()
  b.index = all
}
function clock(b, x, y, z) {
  const p = (a, r, k) => [x + r * Math.sin(a), y + r * Math.cos(a), z + k]
  const ring = (a, d, r, u, c) => {
    for (let j = 0; j < 24; j++) {
      const h = (j * Math.PI) / 12,
        l = ((j + 1) * Math.PI) / 12
      b.quad(p(h, a, d), p(h, r, u), p(l, r, u), p(l, a, d), c)
    }
  }
  const hand = (a, len, w, c, k) => {
    const v = (t, d) => [x + t * Math.sin(a) + d * Math.cos(a), y + t * Math.cos(a) - d * Math.sin(a), z + k]
    b.quad(v(-0.18, -w), v(len, -w), v(len, w), v(-0.18, w), c)
  }
  ring(1.26, 0, 1.22, 0.127, slate)
  ring(1.22, 0.127, 1.087, 0.134, 0xb58b51)
  ring(1.087, 0.134, 0, 0.134, 0xfff7db)
  detail(b, () => {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      b.quad(
        p(a - 0.05, 0.846, 0.14),
        p(a - 0.05, 1, 0.14),
        p(a + 0.05, 1, 0.14),
        p(a + 0.05, 0.846, 0.14),
        iron
      )
    }
    hand(-0.928, 0.658, 0.069, slate, 0.161)
    hand(0.998, 0.879, 0.048, iron, 0.18)
    ring(0.095, 0.204, 0, 0.204, 0xb7422e)
  })
}

function academy(b, Y) {
  // An entrance gallery steps up to the school doors below a broad timber soffit.
  detail(b, () => {
    b.box(0, 0.043, 9.74, 10.91, 0.147, 3.33, 0x9b958e)
    b.box(0, 0.189, 9.36, 10.24, 0.112, 2.58, 0xb3b5ad)
    b.box(0, 0.304, 9.112, 9.75, 0.108, 1.997, ivory)
  })
  b.box(0, 3.562, 9.648, 11.16, 0.346, 3.45, oak, 6, 3, 1, slate, 6)
  b.wall(0, 3.86, 11.394, 11.16, 0.131, 0, slate)
  for (const s of [-1, 1]) {
    b.box(4.763 * s, 0.23, 10.512, 0.28, 3.353, 0.31, oak, 6)
    detail(b, () => {
      b.box(4.763 * s, 0.231, 10.512, 0.358, 0.63, 0.39, slate)
      b.wall(2.48 * s, 3.588, 11.397, 3.51, 0.069, 0, honey, 5)
      b.box(s * 6.73, 0.01, 9.79, 2.14, 0.59, 2.757, 0x9b8c7d)
      b.box(s * 6.73, 0.601, 9.79, 1.91, 0.59, 2.39, 0x6e8a48, 3)
    })
  }
  const x = -5.936
  b.box(x, 4.38, 8.327, 3.134, Y - 3.42, 0.714, 0xdbb998)
  b.box(x, Y + 0.859, 8.25, 3.45, 0.322, 1.253, slate)
  for (const s of [-1, 1]) {
    b.box(x + 1.51 * s, 4.38, 8.729, 0.164, Y - 3.38, 0.183, copper)
    b.box(s * 8.043, 0.075, 8.252, 0.283, Y - 0.02, 0.335, ivory)
  }
  for (const t of [-1, 0, 1]) b.wall(x + t * 0.516, 5.51, 8.702, 0.302, Y - 9.155, 0, slate)
  clock(b, x, Y - 1.265, 8.7)
  // Wood louvres along the classroom windows. Each fin is just a return face.
  for (let i = -3; i < 8; i++) {
    const a = i + 0.5
    b.quad([a, 4.372, 8.24], [a + 0.137, 4.372, 8.547], [a + 0.137, Y, 8.547], [a, Y, 8.24], oak)
    b.wall(a + 0.137, 4.372, 8.549, 0.066, Y - 4.37, 0, 0xd3a576)
  }
  b.box(1.391, 4.658, 8.595, 7.72, 1.846, 0.202, copper)
  b.wall(1.391, 4.697, 8.705, 7.654, 1.789, 0, 0xffffff, 42)
}
function clinic(b, Y) {
  b.floor(0, 0.054, 10.796, 23.65, 2.29, 0x66707a)
  b.floor(0, 0.081, 9.015, 21.42, 1.302, 0xb7bec1)
  b.floor(0, 0.086, 9.52, 21.42, 0.097, 0xffba33)
  for (let i = -3; i <= 3; i++) b.floor(i * 0.53, 0.062, 10.805, 0.267, 2.17, pearl)
  for (const s of [-1, 1]) {
    b.box(s * 5.47, 0.11, 9.14, 0.31, 3.369, 0.38, pearl)
    detail(b, () => b.box(s * 5.47, 0.11, 9.14, 0.459, 0.647, 0.503, slate))
    b.box(s * 6.897, 4.313, 8.212, 0.62, Y - 4.32, 0.494, sea)
    b.box(s * 7.504, 4.313, 8.211, 0.47, Y - 4.32, 0.488, pearl)
    // Two long light strips and curb markers underneath the cantilever.
    detail(b, () => {
      b.box(s * 3.017, 3.381, 10.384, 4.9, 0.079, 0.118, 0xceded9, 5, 1, 1, ivory, 5)
      b.box(s * 8.98, 0.052, 9.228, 0.152, 1.234, 0.152, slate)
      b.box(s * 8.98, 1.141, 9.228, 0.169, 0.089, 0.169, 0xfee066)
    })
  }
  b.box(0, 3.446, 9.916, 13.78, 0.231, 3.844, pearl, 0, 1, 1, slate, 0)
  b.box(0, 3.667, 9.916, 13.928, 0.22, 3.925, sea)
  b.box(-0.926, 4.899, 8.512, 8.244, 2.031, 0.329, pearl)
  b.wall(-0.926, 4.981, 8.687, 8.037, 1.882, 0, 0xffffff, 41)
  // A masonry lift core, with a glowing teal wayfinder against white enamel.
  b.box(5.114, 4.419, 8.266, 2.626, Y - 2.98, 0.843, pearl)
  for (let j = 0; j < 3; j++) b.wall(4.629 + j * 0.488, 5.022, 8.692, 0.154, Y - 7.319, 0, 0x8bbaba)
  b.box(5.114, Y - 1.497, 8.596, 3.07, 3.133, 0.346, pearl)
  b.box(5.114, Y - 0.305, 8.836, 2.38, 0.641, 0.209, 0x087569, 5)
  b.box(5.114, Y - 1.218, 8.837, 0.641, 2.414, 0.213, 0x087569, 5)
  for (let j = 0; j < 4; j++) b.box(-6.97, 5.274 + j * 3.611, 8.398, 1.773, 0.126, 0.426, pearl)
}
export function entrance(b, a, p, face) {
  const offset = b.pos.length
  const school = a.t === 'school'
  const Y = a.wing ? p.sections[0].top : p.height
  const color = school ? copper : sea
  // Recessed doors and rails, plus a continuous accessible threshold.
  detail(b, () => {
    b.box(0, 0.083, 8.303, 5.47, 3.516, 0.229, iron)
    for (const s of [-1, 1]) {
      b.wall(s * 1.32, 0.223, 8.434, 2.554, 3.192, 0, 0xacc8d5, 37)
      b.wall(s * 1.32, 1.324, 8.451, 2.57, 0.182, 0, color)
      b.box(s * 0.15, 0.991, 8.476, 0.042, 0.948, 0.103, ivory)
    }
  })
  if (school) academy(b, Y)
  else clinic(b, Y)
  if (a.wing) {
    b.wall(0, Y + 0.073, 8.321, 16.4, 0.258, 0, color)
    b.box(0, p.height + 0.324, 5.815, 11.743, 0.295, 0.616, color)
  }
  if (!face) return
  const [u, v] = face
  for (let i = offset; i < b.pos.length; i += 3) {
    const x = b.pos[i] - b.x,
      z = b.pos[i + 2] - b.z
    const nx = b.norm[i],
      nz = b.norm[i + 2]
    b.pos[i] = b.x + v * x + u * z
    b.pos[i + 2] = b.z + v * z - u * x
    b.norm[i] = v * nx + u * nz
    b.norm[i + 2] = v * nz - u * nx
  }
}
