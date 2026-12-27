// All equipment is part of the district batch. Three blades on each turbine
// rotate in the vertex shader about the fixed hub, including on the far mesh.
const metal = 0xd3dedf,
  white = 0xf3f5ec,
  dark = 0x415368,
  teal = 0x19817e,
  orange = 0xf77d47
const center = 29.2
export function windStation(b, far, obs) {
  const X = 3.84
  b.beam([X, 0.05, 0], [X, center, 0], 1.073, white, far ? 5 : 10, 0.506)
  b.box(X, center - 0.592, 0, 3.072, 1.26, 1.359, white)
  b.box(X - 0.65, center + 0.668, 0, 0.224, 0.204, 0.242, orange, 5)
  b.beam([X + 1.16, center, 0], [X + 2.15, center, 0], 0.818, metal, far ? 4 : 10, 0.312)
  for (let i = 0; i < 3; i++) {
    const a = (Math.PI * 2 * i) / 3
    const p = (u, w, x = 0) => [
      X + 1.716 + x,
      center + Math.cos(a) * u - Math.sin(a) * w,
      Math.sin(a) * u + Math.cos(a) * w
    ]
    const blade = (r, u, d, h, c) =>
      b.quad(p(r, -d, -0.075), p(u, -h, -0.075), p(u, h, 0.075), p(r, d, 0.075), c, 82)
    if (!far) blade(0.443, 2.6, 0.174, 0.571, white)
    blade(far ? 0.443 : 2.6, 9.18, 0.571, 0.131, white)
    blade(9.18, 10.45, 0.131, 0.065, orange)
  }
  b.box(-6.41, 0, 0, 6.95, 4.61, 17.46, white, 11, 1, 0.33, metal)
  b.box(-6.41, 4.48, 0, 7.37, 0.36, 17.87, teal)
  b.quad(
    [-10.06, 5.72, -8.2],
    [-10.06, 5.72, 8.2],
    [-2.86, 4.96, 8.2],
    [-2.86, 4.96, -8.2],
    0x275281,
    83,
    8,
    4
  )
  if (far) return
  obs(-6.41, 0, 7.39, 17.95, 5.92)
  obs(X, 0, 2.89, 2.89, 31)
  b.beam([X, 0, 0], [X, 0.75, 0], 1.597, dark, 14)
  b.beam([X, 0.74, 0], [X, 0.96, 0], 1.287, teal, 14)
  b.box(X, 1.11, 1.017, 0.813, 1.87, 0.115, dark)
  b.box(X, 2.954, 1.093, 1.23, 0.165, 0.297, 0xfff6ce, 5)
  for (const z of [-7.42, 7.42]) {
    const side = Math.sign(z)
    b.box(X, 0.02, z, 12, 0.27, 4.21, dark)
    obs(X, z, 12, 4.22, 3.77)
    for (const x of [-0.35, 2.47, 5.28, 8.06]) {
      b.box(x, 0.29, z, 2.58, 3.32, 3.68, metal)
      b.box(x, 3.52, z, 2.69, 0.198, 3.79, teal)
      b.box(x, 0.35, z + 1.88 * side, 2.39, 1.65, 0.126, dark, 84)
      b.box(x, 2.25, z + 1.864 * side, 0.93, 0.242, 0.088, 0x67e9cb, 5)
      b.box(x + 0.87, 2.36, z + 1.883 * side, 0.072, 0.59, 0.121, dark)
    }
  }
  b.box(-6.38, 0.13, 8.766, 3.6, 2.87, 0.14, dark, 17, 0.48, 0.29)
  b.box(-6.38, 3.09, 9.03, 5.57, 0.237, 1.11, teal)
  b.box(-6.38, 3.04, 9.45, 4.91, 0.043, 0.124, 0xfff2c4, 5)
  b.box(-6.38, 0.005, 9.23, 5.4, 0.194, 1.19, metal)
  for (let i = 0; i < 4; i++) b.box(-0.635, 0.067, -4.67 + i * 3.06, 2.37, 0.024, 0.142, orange)
}
export function heatPlant(b, far, obs) {
  b.box(-1.56, 0.06, 0, 16.31, 10.63, 17.3, white, 13, 1, 0.912, metal)
  b.box(-1.56, 8.28, 0, 16.44, 1.16, 17.52, teal)
  for (const z of [-4, 4]) {
    b.beam([8.18, 0.014, z], [8.18, 16.18, z], 2.13, metal, far ? 5 : 12, 1.751)
    b.beam([8.18, 16.18, z], [8.18, 22.5, z], 1.27, white, far ? 5 : 10, 1.097)
    b.beam([8.18, 21.17, z], [8.18, 22.06, z], 1.19, teal, far ? 5 : 10)
    if (far) continue
    b.beam([8.18, 22.51, z], [8.18, 22.56, z], 0.906, dark, 10)
    for (const y of [4, 9, 14]) b.beam([8.18, y, z], [8.18, y + 0.265, z], 2.203, dark, 12)
    b.box(0.7, 10.71, z, 6.3, 2, 6.45, metal, 84, 1, 1, white)
    b.floor(0.7, 12.738, z, 4.8, 4.8, dark, 66)
    for (const dx of [-7.21, -5.68, -4.15]) {
      b.beam([dx, 10.556, z], [dx, 13.83, z], 0.33, metal, 6)
      b.beam([dx, 13.82, z], [8, 13.82, z], 0.305, dx === -7.21 ? orange : metal, 5)
    }
  }
  if (far) return
  obs(-1.56, 0, 16.44, 17.52, 14)
  obs(8.18, 0, 4.52, 12.32, 22.61)
  b.box(-1.56, 0.098, 8.76, 8, 4.52, 0.25, dark, 84)
  b.box(-1.56, 4.877, 9.16, 9, 0.213, 1.5, teal)
  for (const x of [-4, 1]) b.box(x, 4.77, 9.76, 3.88, 0.089, 0.18, 0xfff9ce, 5)
}
