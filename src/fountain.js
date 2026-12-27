import * as T from 'three'
import { Batch } from './graphics.js'
import { L, at } from './sim.js'

const tau = Math.PI * 2
// Turn one section of a moulding around the vertical axis. No interior caps.
function turn(b, r, y, R, Y, clr, k = 0, n = 16) {
  const pt = (a, r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      A = ((i + 1) * tau) / n
    const top = pt(a, R, Y)
    b.quad(pt(a, r, y), top, R ? pt(A, R, Y) : pt(A, r, y), pt(A, r, y), clr, k)
  }
}
export function basin(b) {
  turn(b, 2.74, 0.073, 2.74, 0.421, 0x586b70, 56)
  turn(b, 2.74, 0.421, 2.83, 0.513, 0xaf9981)
  turn(b, 2.83, 0.513, 2.83, 0.634, 0x998674)
  turn(b, 2.83, 0.634, 2.471, 0.634, 0xebd7ae)
  turn(b, 2.471, 0.634, 2.471, 0.528, 0x3e7982)
  turn(b, 2.48, 0.535, 0, 0.535, 0x4aafbb, 69)
  turn(b, 0.566, 0.53, 0.234, 1.18, 0xcab798, 0, 10)
  turn(b, 0.234, 1.18, 1.07, 1.637, 0x678c85, 0, 10)
  turn(b, 1.07, 1.637, 1.07, 1.757, 0xb09b70, 0, 10)
  turn(b, 1.07, 1.757, 0, 1.757, 0x6fb3bd, 69, 10)
}

// A jet follows a ballistic arc. Its velocity and brightness vary along
// the curve in the material. Both eyes see the same stream at the same time.
function jet(b, angle, r, y, R, Y, arc, width, n) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const point = (i, d, tilt) => {
    const t = i / n,
      h = y + (Y - y) * t + arc * t * (1 - t),
      s = r + (R - r) * t
    const w = width * (1 - 0.42 * t) * d
    return [s * dx + w * (dz + tilt * dx), h - tilt * w * 0.82, s * dz + w * (-dx + tilt * dz)]
  }
  for (let i = 0; i < n; i++)
    for (const tilt of [-0.76, 0.76]) {
      b.quad(
        point(i, -1, tilt),
        point(i, 1, tilt),
        point(i + 1, 1, tilt),
        point(i + 1, -1, tilt),
        0xbcecf5,
        70
      )
      const u = b.uv.length - 8
      for (let a = 0; a < 4; a++) b.uv[u + 2 * a + 1] = (i + (a >= 2 ? 1 : 0)) / n + angle * 0.26
    }
}

export function jets() {
  const b = new Batch()
  turn(b, 0.583, 0.534, 0.563, 0.686, 0x426c68, 0, 12)
  turn(b, 0.563, 0.686, 0.402, 0.72, 0xdaba83, 0, 12)
  turn(b, 0.964, 1.535, 1.027, 1.588, 0x355954, 0, 12)
  turn(b, 1.073, 1.678, 1.073, 1.711, 0xe5d088, 0, 16)
  turn(b, 0.139, 1.75, 0.106, 1.91, 0x8d6d42, 0, 8)
  turn(b, 2.784, 0.448, 2.817, 0.49, 0xcdb37e)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    jet(b, a, 0.97, 1.762, 1.536, 0.53, 1.388, 0.073, 5)
    jet(b, a + 0.19, 0.08, 1.89, 0.87, 1.752, i % 2 ? 3.53 : 5.57, 0.034, 9)
    const x = 2.77 * Math.cos(a),
      z = 2.77 * Math.sin(a)
    b.wall(x, 0.164, z, 0.33, 0.183, Math.PI / 2 - a, 0x506360)
    b.wall(x * 1.002, 0.202, z * 1.002, 0.249, 0.105, Math.PI / 2 - a, 0xffdda8, 5)
  }
  // Flower beds at the entrance. A band of leaves and flowers on each side
  // reuses the tree texture and costs no animation or simulation updates.
  for (const s of [-1, 1]) {
    const x = 3.292 * s
    b.box(x, 0.313, 7.203, 1.053, 0.213, 4.562, 0x985c3a)
    b.box(x, 0.528, 7.203, 1.119, 0.09, 4.647, 0xc8865a)
    b.box(x, 0.612, 7.203, 1.045, 0.044, 4.55, 0x4a6331)
    for (let i = 0; i < 6; i++) {
      const z = 5.324 + i * 0.749
      for (let d of [-1, 1]) {
        b.wall(
          x + d * 0.307,
          0.63,
          z,
          1.127,
          0.524 + (i % 3) * 0.098,
          Math.PI / 2 + 0.38 * Math.cos(i),
          0xcce191,
          68
        )
        b.wall(x, 0.615, z + 0.087 * d, 1.072, 0.624 + (i % 2) * 0.144, d * 0.28, 0xcaddaf, 68)
      }
    }
    for (let j of [-1, 0, 1])
      b.wall(
        x + 0.392 * j,
        0.678,
        7.236 + j * 0.065,
        4.46,
        0.76 + 0.09 * (1 - Math.abs(j)),
        Math.PI / 2,
        j === 0 ? 0xffb954 : s > 0 ? 0xfb7690 : 0xccacff,
        71
      )
  }
  return b
}
export function fountainKits(mat) {
  const group = new T.InstancedMesh(jets().cityMesh(mat).geometry, mat, 9)
  const transform = new T.Matrix4()
  group.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.frustumCulled = false
  group.count = 0
  let oldX = Infinity,
    oldZ = 0,
    radius = 0
  function sync(c, x, z, r) {
    if (!r) {
      group.visible = false
      return
    }
    if (radius === r && Math.abs(oldX - x) + Math.abs(oldZ - z) < 1.56) {
      group.visible = !!group.count
      return
    }
    group.count = 0
    oldX = x
    oldZ = z
    radius = r
    const ax = Math.round(x / L),
      az = Math.round(z / L)
    for (let i = ax - 1; i <= ax + 1; i++)
      for (let j = az - 1; j <= az + 1; j++) {
        if (at(c, i, j)?.t !== 'park' || (x - i * L) ** 2 + (z - j * L) ** 2 > r * r) continue
        transform.makeTranslation(i * L, 0, j * L)
        group.setMatrixAt(group.count++, transform)
      }
    group.visible = !!group.count
    if (group.visible) group.instanceMatrix.needsUpdate = true
  }
  return {
    group,
    sync,
    reset() {
      oldX = Infinity
      group.visible = false
    }
  }
}
