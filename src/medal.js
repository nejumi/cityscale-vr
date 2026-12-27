// A 31 cm enamel and brass medallion on a little walnut stand.
// The face points to the mayor's chair, along the negative Z axis.
export const medal = { x: 1.19, y: 1.221, z: -4.931 }
export function deskMedal(b, id) {
  const { x, y, z } = medal
  const brass = 0xe7b351,
    cream = 0xffefbf,
    ink = 0x133649,
    wood = 0x704332
  const enamel = { block: 0x128974, port: 0x1f6895, rush: 0xb44034 }[id]
  const pt = (r, a, d) => [x + r * Math.cos(a), y + r * Math.sin(a), z + d]
  const n = 28,
    turn = (Math.PI * 2) / n
  b.box(x, 0.924, z, 0.358, 0.043, 0.193, wood, 6)
  b.box(x, 0.967, z, 0.341, 0.012, 0.182, brass, 61)
  b.box(x, 0.979, z, 0.332, 0.055, 0.181, ink)
  b.box(x, 0.992, z - 0.091, 0.226, 0.032, 0.009, brass, 61)
  b.box(x, 1.032, z, 0.153, 0.108, 0.078, brass, 61)
  const ring = (r, d, t, h, col, k = 61) => {
    for (let i = 0; i < n; i++) {
      const a = i * turn,
        l = a + turn
      b.quad(pt(t, l, h), pt(t, a, h), pt(r, a, d), pt(r, l, d), col, k)
    }
  }
  ring(0.155, 0.019, 0.155, -0.02, brass)
  ring(0.147, 0.019, 0.155, 0.02, brass)
  ring(0, 0.019, 0.147, 0.019, wood, 6)
  ring(0.144, -0.026, 0.155, -0.02, brass)
  ring(0.135, -0.028, 0.144, -0.026, cream)
  ring(0.131, -0.023, 0.135, -0.028, brass)
  ring(0, -0.023, 0.131, -0.023, enamel, 0)
  for (let i = 0; i < 14; i++) {
    const a = 2 * i * turn
    const p = pt(0.116, a, -0.024)
    b.wall(p[0], p[1] - 0.004, p[2], 0.008, 0.008, Math.PI, cream, 5)
  }
  const stamp = (u, v, w, h, c = cream, d = 0) =>
    b.wall(x + u, y + v - h / 2, z - 0.026 - d, w, h, Math.PI, c, 5)
  const slab = (coords, c = cream, d = 0) => {
    const p = coords.map(([a, l]) => [x + a, y + l, z - 0.026 - d])
    b.quad(p[0], p[1], p[2], p[3] || p[2], c, 5)
  }
  if (id === 'block') {
    stamp(0, -0.018, 0.112, 0.092)
    slab(
      [
        [-0.087, 0.01],
        [0.087, 0.01],
        [0, 0.084]
      ],
      cream,
      0.001
    )
    stamp(0.013, -0.033, 0.033, 0.062, enamel, 0.002)
    stamp(-0.028, -0.019, 0.023, 0.025, enamel, 0.002)
  } else if (id === 'port') {
    slab([
      [-0.094, -0.008],
      [0.096, -0.008],
      [0.065, -0.05],
      [-0.061, -0.05]
    ])
    stamp(0.051, 0.023, 0.046, 0.055)
    stamp(0.051, 0.065, 0.021, 0.027)
    for (let j = 0; j < 2; j++) stamp(-0.006 - j * 0.039, 0.014, 0.033, 0.025)
    stamp(0.01, -0.069, 0.116, 0.008)
  } else {
    stamp(0, 0.01, 0.108, 0.119)
    stamp(0, 0.021, 0.087, 0.044, ink, 0.003)
    stamp(0, 0.021, 0.005, 0.044, cream, 0.004)
    for (const q of [-1, 1]) {
      stamp(q * 0.032, -0.023, 0.016, 0.014, ink, 0.003)
      slab(
        [
          [q * 0.039, -0.046],
          [q * 0.027, -0.046],
          [q * 0.054, -0.079],
          [q * 0.069, -0.079]
        ],
        cream,
        0.001
      )
    }
  }
}
