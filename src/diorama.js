// City Hall's scale model. Heights and footprints follow the street meshes.
// Local coordinates are metres, relative to the centre of the civic lot.
import { L, land, at, key } from './sim.js'
import { Batch } from './graphics.js'
import { silhouette } from './skyline.js'
import * as T from 'three'

const scale = 144,
  stride = L / scale,
  rx = 8,
  rz = 6
export const table = { x: 6.43, z: 3.55, w: 3.064, d: 2.45, y: 0.843 }
const gold = 0xe5bf75,
  deep = 0x234957,
  stone = 0xf7efd7
const materials = {
  hall: 0xffcb75,
  r: 0xa5d4b3,
  c: 0x92c6e4,
  i: 0xe6b07a,
  school: 0xe5a973,
  hospital: 0xe18977,
  power: 0x9db3bc,
  water: 0x7ec4d0,
  bus: 0xbc95da
}
export function plinth(b, obs) {
  const { x, z, w, d, y } = table
  obs(x, z, w, d, y)
  b.box(x, 0.09, z, w - 0.31, 0.086, d - 0.31, 0x3e473e)
  b.box(x, 0.176, z, w - 0.21, 0.544, d - 0.21, 0xae7955, 6, 2, 1)
  b.box(x, 0.68, z, w - 0.19, 0.025, d - 0.19, gold)
  b.box(x, 0.719, z, w, 0.084, d, deep)
  b.box(x, 0.785, z, w + 0.004, 0.015, d + 0.004, gold)
  b.box(x, 0.8, z, w, 0.033, d, deep)
  b.floor(x, y - 0.005, z, w - 0.196, d - 0.25, 0x448c9e)
}
const center = (hall) => ({ x: hall.x - 1, z: hall.z - 2 })
export function insideLobby(hall, pt) {
  const x = pt.x - hall.x * L,
    z = pt.z - hall.z * L
  return x > 2.64 && x < 9.49 && z > 0.08 && z < 8.21
}
function eachLot(hall, run) {
  const focus = center(hall)
  for (let j = -rz; j <= rz; j++)
    for (let i = -rx; i <= rx; i++) {
      const x = focus.x + i,
        z = focus.z + j
      if (land(x, z)) run(x, z, table.x + i * stride, table.z + j * stride)
    }
}
export function scaleTracks(hall, tracks = []) {
  const focus = center(hall)
  const rail = new Map()
  for (const { a, dx, dz, len } of tracks) {
    for (let j = 0; j <= len; j++) {
      const x = a.x + j * dx,
        z = a.z + j * dz
      if (Math.abs(x - focus.x) > rx || Math.abs(z - focus.z) > rz) continue
      const k = key(x, z)
      rail.set(k, (rail.get(k) || 0) | (dx ? 1 : 2))
    }
  }
  return rail
}
export function neighborhoodKey(c, hall, rail) {
  let hash = key(hall.x, hall.z) + '|'
  eachLot(hall, (x, z) => {
    const a = at(c, x, z)
    hash += a
      ? a.t +
        a.l +
        (a.generator || '') +
        (a.wing ? 'w' : '') +
        (rail?.get(key(x, z)) || 0) +
        (a.station ? 's' : a.arterial ? 'a' : '')
      : '-'
  })
  return hash
}
function profile(a) {
  if (!a.l && ['c', 'r', 'i'].includes(a.t)) return [16, 16, 0.75]
  if (['school', 'hospital', 'c'].includes(a.t) || (a.t === 'r' && a.l > 1)) {
    const { height, w, d } = silhouette(a)
    return [w, d, height]
  }
  if (a.t === 'hall') return [18.7, 16, 17.9]
  if (a.t === 'r') return [13, 11, 7.6]
  if (a.t === 'bus') return [7, 4, 3.1]
  if (a.t === 'power') return a.generator === 'wind' ? [8, 16, 5.5] : [16, 12, a.generator ? 11 : 9.3]
  if (a.t === 'water') return [17, 15, 4.8]
  return [18, 16, 7 + a.l * 3]
}
function relief(c, hall, rail) {
  const b = new Batch()
  const cells = []
  const y = table.y,
    ox = hall.x * L,
    oz = hall.z * L
  b.move(ox, oz)
  eachLot(hall, (x, z, u, v) => {
    const a = at(c, x, z),
      t = a?.t
    const start = b.index.length / 3
    const ground =
      t === 'road' ? (a.arterial ? 0x5299ac : 0x627583) : t === 'park' ? 0x77b57b : a ? 0xf3ead7 : 0xc6d5b3
    let roof = y
    b.floor(u, y, v, stride + 0.00005, stride + 0.00005, ground)
    if (t === 'road') {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1]
      ]) {
        if (at(c, x + dx, z + dz)?.t !== 'road') continue
        b.floor(u + dx * 0.044, y + 0.001, v + dz * 0.044, dx ? 0.064 : 0.005, dz ? 0.064 : 0.005, 0xdbe5da)
      }
      const line = rail?.get(key(x, z))
      if (line) {
        for (const axis of [1, 2])
          if (line & axis) {
            const pos = axis === 1 ? 0.049 : 0.065
            b.box(
              u,
              y + pos,
              v,
              axis === 1 ? stride : 0.047,
              0.012,
              axis === 1 ? 0.047 : stride,
              deep,
              0,
              1,
              1,
              0x36e6d4
            )
            roof = y + pos + 0.012
          }
      }
      if (a.station) {
        b.box(u, y, v, line === 2 ? 0.074 : 0.134, 0.085, line === 2 ? 0.134 : 0.074, deep)
        b.box(u, y + 0.085, v, line === 2 ? 0.079 : 0.158, 0.016, line === 2 ? 0.158 : 0.079, 0x4ee5dc)
        roof = y + 0.101
      }
    } else if (t === 'park') {
      b.beam([u, y, v], [u, y + 0.058, v], 0.053, 0x39825c, 6, 0.012)
      roof = y + 0.058
    } else if (t) {
      const [w, d, h] = profile(a)
      const col = materials[t] || stone
      roof = y + h / scale
      b.floor(u + 0.004, y + 0.0006, v + 0.004, (w + 2.1) / scale, (d + 2.1) / scale, 0xb7b49c)
      b.box(u, y, v, w / scale, h / scale, d / scale, col, 60, 1, h / 4.6, t === 'hall' ? gold : stone)
      if (t === 'power' && a.generator === 'wind') {
        const X = u + 0.031,
          Y = y + 29.2 / scale
        b.beam([X, y, v], [X, Y, v], 0.0068, stone, 6, 0.004)
        b.box(X, Y - 0.0049, v, 0.027, 0.0098, 0.011, stone)
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3,
            dy = Math.cos(a),
            dz = Math.sin(a)
          const edge = (r, s) => [X + 0.0137, Y + r * dy - s * dz, v + r * dz + s * dy]
          b.quad(edge(0, -0.006), edge(0.07, -0.0011), edge(0.07, 0.0011), edge(0, 0.006), 0xf4f7ff)
        }
        roof = Y + 0.07
      } else if (t === 'power' && a.generator === 'compact') {
        for (const dz of [-0.028, 0.028])
          b.beam([u + 0.047, roof, v + dz], [u + 0.047, y + 22.5 / scale, v + dz], 0.014, stone, 6, 0.009)
        roof = y + 22.5 / scale
      }
      if (t === 'hall' || h > 35) {
        b.box(u, roof, v, 0.066, 0.023, 0.055, t === 'hall' ? gold : 0xc5ccc6)
        roof += 0.023
      }
      if (t === 'hall') {
        b.beam([u, roof, v], [u, roof + 0.135, v], 0.004, gold, 5)
        b.wall(u + 0.036, roof + 0.083, v, 0.072, 0.052, 0, 0xf2653d, 5)
        roof += 0.135
      }
    }
    cells.push({ start, x, z, roof, wx: ox + u, wz: oz + v })
  })
  return { b, cells }
}
export function makeRelief(c, hall, mat, rail) {
  const { b, cells } = relief(c, hall, rail)
  const mesh = b.cityMesh(mat)
  mesh.name = 'City Hall scale model'
  const hits = []
  // Each triangle belongs to exactly one lot, including the faces of the towers.
  function hit(ray) {
    hits.length = 0
    if (!mesh.visible) return
    const found = ray.intersectObject(mesh, false, hits)[0]
    if (!found) return
    let low = 0,
      high = cells.length
    while (high > low + 1) {
      const mid = (low + high) >> 1
      if (cells[mid].start <= found.faceIndex) low = mid
      else high = mid
    }
    return { ...cells[low], distance: found.distance }
  }
  return { mesh, hit, cells }
}
export function makeCursor() {
  const shape = new T.RingGeometry(0.052, 0.071, 24).rotateX(-Math.PI / 2)
  const cursor = new T.Mesh(
    shape,
    new T.MeshBasicMaterial({ color: 0x43fff1, depthTest: false, depthWrite: false, side: T.DoubleSide })
  )
  cursor.visible = false
  cursor.renderOrder = 26
  return cursor
}
