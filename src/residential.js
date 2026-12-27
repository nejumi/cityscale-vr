import * as T from 'three'
import { L, rand, at } from './sim.js'
import { Batch } from './graphics.js'

const roof = [0x4b535f, 0x445869, 0x965740, 0x5b5957, 0x4a6377]
const metal = 0x40454a
// The same plan anchors permanent geometry, collision boxes and the close-up
// details. The two rows have their own entrances onto opposite sides.
export function home(x, z, i, j) {
  const u = rand(x + i, z, j),
    q = rand(x, z, 2)
  const w = 7.28 + u,
    d = 7.15 + q,
    H = 5.46 + u * 0.45
  const skin = Math.floor(4 * u)
  return {
    X: i * 5.35,
    Z: j * 5,
    j,
    i,
    u,
    w,
    d,
    H,
    skin,
    roof: roof[Math.floor(5 * u)],
    hip: skin === 0 || skin === 3
  }
}

function roofing(b, p) {
  const { X: x, Z: z, H, u, w, d, hip, roof } = p
  const width = w + 0.74,
    depth = d + 0.85
  const ridge = hip ? width - 3.7 : width
  const y = H + 0.1,
    h = y + 1.13 + u * 0.76
  const roofId = 65
  for (const side of [-1, 1]) {
    const a = z + (side * depth) / 2
    b.quad(
      [x - (side * width) / 2, y, a],
      [x + (side * width) / 2, y, a],
      [x + (side * ridge) / 2, h, z],
      [x - (side * ridge) / 2, h, z],
      roof,
      roofId
    )
    const end = x + (side * width) / 2,
      top = x + (side * ridge) / 2
    b.quad(
      [end, y, z + (side * depth) / 2],
      [end, y, z - (side * depth) / 2],
      [top, h, z],
      [top, h, z],
      hip ? roof : 0xbbafa2,
      hip ? roofId : 0
    )
    // One folded metal edge. The soffit below it closes the overhang.
    b.wall(x, y - 0.155, a, width, 0.16, side === 1 ? 0 : Math.PI, metal)
    b.wall(end, y - 0.155, z, depth, 0.16, (side * Math.PI) / 2, metal)
  }
  b.floor(x, y - 0.15, z, width, depth, 0x8e7d68)
  b.box(x, h - 0.078, z, ridge + 0.038, 0.148, 0.216, roof)
}
export function residences(b, a, obs, tree) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = home(a.x, a.z, i, j)
      const { X, Z, H, u, w, d, skin } = p
      const clr = 0xfffdf8
      b.floor(X, 0.071, Z, 10.07, 10.08, 0xece6da, 2, 3.2)
      b.floor(X - 2.65 * j, 0.077, Z + j * 5.795, 2.02, 2.4, 0xe4dccb, 2, 3.2)
      const theta = j === 1 ? 0 : Math.PI
      b.wall(X, 0.1, Z + (j * d) / 2, w, H, theta, clr, 20 + skin)
      b.wall(X, 0.1, Z - (j * d) / 2, w, H, theta + Math.PI, clr, 24 + skin)
      for (const side of [-1, 1])
        b.wall(X + (side * w) / 2, 0.1, Z, d, H, (side * Math.PI) / 2, clr, 24 + skin)
      roofing(b, p)
      const y = 0.1 + H * 0.482
      b.box(X, y, Z + j * (d / 2 + 0.279), w * 0.921, 0.151, 0.66, skin === 3 ? 0xae6242 : metal)
      // Leave a clear opening at the actual door, including the north row.
      b.box(X + 1.06 * j, 0.08, Z + j * 5.565, 5.42, 0.59, 0.214, 0xc4bcb1, 56)
      tree(b, X + j * 3.797, Z + j * 4.69, 3.4 + 2 * u, u)
      obs(X, Z, w, d, H + 1.27)
      obs(X + j * (w / 2 + 0.22), Z + j * (d / 2 - 1.08), 0.47, 1.1, 0.88)
      obs(X + 1.06 * j, Z + j * 5.49, 5.42, 0.45, 0.75)
    }
}

// A single copy of each porch kit is shared by every home in town.
// Coordinates are measured from the centre of the front edge facing south.
export function porch(warm) {
  const b = new Batch()
  const box = b.box.bind(b)
  const steel = warm ? 0x50453e : 0x293945,
    amber = warm ? 0xb37246 : 0x645041
  const pane = warm ? 0xf6e8d6 : 0x869298
  const door = -2.64
  for (let s of [-1, 1]) {
    box(door + s * 0.786, 0.1, 0.052, 0.068, 2.55, 0.16, steel)
    box(3.628 * s, 0.078, 0.038, 0.076, 5.51, 0.104, steel)
    box(s * 3.282, 2.894, 0.42, 0.072, 1.05, 0.068, steel)
    box(s * 3.282, 2.982, 0.22, 0.072, 0.87, 0.404, pane)
    box(s * 1.123, 2.899, 0.598, 0.054, 1.09, 0.054, steel)
  }
  box(door, 0.082, 0.47, 1.93, 0.088, 0.947, 0xaca292)
  box(door, 0.17, 0.269, 1.74, 0.075, 0.537, 0xe8dece, 7, 4, 1)
  box(door, 2.547, 0.31, 1.98, 0.138, 0.753, steel)
  box(door, 2.534, 0.361, 0.32, 0.021, 0.101, 0xffdda2, 5)
  box(0, 3.893, 0.617, 6.71, 0.077, 0.079, steel)
  for (let y of [2.947, 3.151, 3.35, 3.548, 3.751]) box(0, y, 0.591, 6.58, 0.084, 0.05, amber)
  box(0, 5.391, 0.28, 7.89, 0.087, 0.112, steel)
  // Street number plate, mail slot and lit intercom.
  box(-1.385, 0.16, 1.631, 0.56, 1.18, 0.378, 0xd9d3c5, 56)
  box(-1.385, 1.34, 1.631, 0.61, 0.07, 0.428, steel)
  box(-1.385, 0.817, 1.855, 0.444, 0.24, 0.111, warm ? 0x904930 : steel)
  box(-1.385, 0.98, 1.919, 0.322, 0.035, 0.029, 0x151e27)
  box(-1.452, 1.159, 1.825, 0.17, 0.129, 0.046, 0x48555b)
  box(-1.452, 1.197, 1.851, 0.065, 0.041, 0.021, 0xf6d58c, 5)
  // Two offset rows of the existing tree canopy trim the low hedge.
  for (let i = 0; i < 6; i++) {
    let u = rand(i, warm ? 1 : 0)
    b.wall(
      -0.793 + i * 0.765,
      0.597,
      1.533,
      1.113,
      0.714 + 0.128 * u,
      0.231 * (u - 0.5),
      warm ? 0xd9e798 : 0xa9d997,
      68
    )
    b.wall(-0.6 + i * 0.7, 0.57, 1.101, 1.117, 0.816 + 0.184 * u, 1.43 * u - 0.611, 0xb3d492, 68)
  }
  box(1.125, 0.57, 1.22, 4.27, 0.298, 0.412, warm ? 0x5b8438 : 0x386836, 67)
  box(4.105, 0.196, -1.08, 0.442, 0.681, 0.978, 0xf4f1e8)
  b.wall(4.331, 0.207, -1.08, 0.963, 0.648, Math.PI / 2, 0xffffff, 66)
  for (const z of [-1.393, -0.776]) box(4.105, 0.078, z, 0.422, 0.123, 0.139, 0x465669)
  box(3.962, 0.34, -1.76, 0.086, 1.78, 0.071, 0x9d9481)
  return b
}

export function doorsteps(mat) {
  const root = new T.Group()
  const groups = [false, true].map((warm) => {
    const m = new T.InstancedMesh(porch(warm).cityMesh(mat).geometry, mat, 32)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.count = 0
    root.add(m)
    return m
  })
  let previousX = Infinity,
    previousZ = Infinity,
    radius = 0
  const transform = new T.Matrix4()
  function sync(c, x, z, r) {
    root.visible = !!r
    if (!r) return
    if (radius === r && Math.abs(x - previousX) + Math.abs(z - previousZ) < 0.85) return
    radius = r
    previousX = x
    previousZ = z
    for (const m of groups) m.count = 0
    const ax = Math.round(x / L),
      az = Math.round(z / L)
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const a = at(c, ax + dx, az + dz)
        if (a?.t !== 'r' || a.l !== 1) continue
        for (const i of [-1, 1])
          for (const j of [-1, 1]) {
            const p = home(a.x, a.z, i, j)
            const X = a.x * L + p.X,
              Z = a.z * L + p.Z + (j * p.d) / 2
            if ((z - Z) * j < -2.4 || (X - x) ** 2 + (Z - z) ** 2 > r * r) continue
            const m = groups[+p.hip]
            const s = p.H / 5.65
            transform.makeScale((j * p.w) / 7.78, s, j)
            transform.setPosition(X, 0.1 * (1 - s), Z)
            m.setMatrixAt(m.count++, transform)
          }
      }
    for (const m of groups) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
  return {
    root,
    sync,
    reset() {
      previousX = Infinity
      root.visible = false
    }
  }
}
