import { platform } from './wheel-art.js'
import { windStation, heatPlant } from './power-station.js'
import { entrance } from './campus.js'
import { boxFor } from './visibility.js'
import { basin, fountainKits } from './fountain.js'
import { residences, doorsteps } from './residential.js'
import { freightCar, cargoRun, assignCargo } from './cargo-rail.js'
import { hall } from './city-hall.js'
import { crossing, harbor } from './harbor.js'
import { walkways } from './sidewalk.js'
import { crowd } from './people.js'
import { assignFleet, driveFleet } from './traffic.js'
import { road, shelter } from './roads.js'
import { silhouette, distantTower, upperFloors } from './skyline.js'
import { corridors, trainOffset } from './transit.js'
import { exterior, bodyPaint } from './exterior.js'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Batch } from './graphics.js'
import { xmin, xmax, zmin, zmax, key, land, L, rand, at, coast, dirs, zoned } from './sim.js'
const pi = Math.PI,
  white = 0xffffff,
  iron = 0x425562,
  cream = 0xeee7dc,
  slate = 0x53616c,
  grey = 0xb7bec2,
  coal = 0x263441,
  teal = 0x0b858e
const trees = [0xd9ffed, 0xcdedc6, 0xe0fdcb, 0xfff9db, 0xd3fffc]
function tree(b, x, z, h, r, y = 0.04) {
  for (let i = 0; i < 3; i++)
    b.wall(x, y, z, h * (0.71 + r * 0.18), h, r * pi + (i * pi) / 3, trees[Math.floor(r * 5)], 4)
}
function bench(b, x, z, y = 0.09) {
  for (let i of [-1, 1]) b.box(x + i * 0.78, y, z, 0.09, 0.46, 0.45, iron)
  b.box(x, y + 0.42, z, 2, 0.11, 0.57, 0xb37849)
  b.box(x, y + 0.55, z - 0.23, 2, 0.32, 0.1, 0xa76c42)
}
function pitched(b, x, z, w, d, y, col, rise = 1.8) {
  let l = x - w / 2,
    r = x + w / 2,
    t = z - d / 2,
    f = z + d / 2,
    h = y + rise
  for (let q of [1, -1]) {
    let a = q === 1 ? f : t
    b.quad(
      [x - (q * w) / 2, y, a],
      [x + (q * w) / 2, y, a],
      [x + (q * w) / 2, h, z],
      [x - (q * w) / 2, h, z],
      col
    )
    let c = q === 1 ? r : l
    b.quad([c, y, t], [c, y, f], [c, h, z], [c, h, z], col)
    b.box(x, y - 0.13, a, w, 0.14, 0.18, coal)
  }
  b.box(x, h - 0.1, z, w, 0.19, 0.23, col)
}
function tower(b, a, r, p, obs, face) {
  const { x, z, t } = a,
    { w, d, height: H } = p
  b.box(0, 0.08, 0, w, 4.2, d, 0xb1a69c)
  for (let i = 0; i < 4; i++) {
    let ang = (i * pi) / 2,
      s = Math.sin(ang),
      c = Math.cos(ang),
      W = i % 2 ? d : w,
      depth = (i % 2 ? w : d) / 2 + 0.014
    const face = (u, y, dep, width, height, color, k, repeat = 1) =>
      b.wall(s * dep + c * u, y, c * dep - s * u, width, height, ang, color, k, repeat)
    for (let j of [-1, 1]) {
      let store = t === 'c' ? Math.floor(rand(x, z, i * 3 + j + 9) * 6) : t === 'r' ? 6 : 7
      face(j * W * 0.25, 0.09, depth, W / 2 - 0.12, 4.1, white, 30 + store)
    }
    if (t === 'c' && (i === 0 || i === 1)) {
      face(-W * 0.31, 4.45, depth + 0.42, 5.85, 1.4, white, 48 + Math.floor(r * 4))
    }
  }
  b.box(0, 4.18, 0, w + 1.3, 0.28, d + 1.3, slate)
  upperFloors(b, p)
  if (p.civic) entrance(b, a, p, face)
  obs(0, 0, w, d, H + (p.landmark ? 7.2 : 1.47 + p.seed * 2.9))
}
function lot(b, a, obs, profile, curb, face) {
  const { x, z, t, l } = a,
    r = rand(x, z),
    q = rand(x, z, 2)
  let lawn = t === 'park' || (t === 'r' && l === 1) || t === 'bus'
  b.floor(0, 0, 0, L, L, lawn ? 0x98ce95 : 0xe6e8e9, lawn ? 3 : 2, lawn ? 17 : 3.6)
  if (t === 'hall') hall(b, obs, tree)
  else if (zoned(t) && !l) {
    b.floor(0, 0.08, 0, 18, 18, 0xf7deac, 2, 6)
    for (let k of [-1, 1]) {
      b.box(k * 9, 0.1, 0, 0.16, 1.55, 18, 0xf0eeea)
      b.box(0, 0.1, k * 9, 18, 1.55, 0.16, 0xe6e5df)
      b.box(0, 0.92, k * 9, 18, 0.14, 0.19, 0x349799)
    }
    b.box(-6, 0.1, -4, 0.55, 9, 0.55, 0xe9b337)
    b.box(-1, 9, -4, 15, 0.37, 0.5, 0xf0b934)
    obs(0, 0, 18, 18, 2)
  } else if (t === 'r' && l === 1) {
    residences(b, a, obs, tree)
  } else if (['c', 'r', 'hospital', 'school'].includes(t)) {
    tower(b, a, r, profile, obs, face)
    tree(b, 10.5, 9.8, 5.5 + q * 2, r)
    tree(b, -10.34, -9, 5.5 + 2 * r, q)
    if (t === 'c') bench(b, -6, 10.65)
  } else if (t === 'park' || t === 'bus') {
    b.floor(0, 0.07, 0, 4, 24, cream, 2, 2.6)
    b.floor(0, 0.072, 0, 24, 4, cream, 2, 2.6)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let u = rand(x + i, z + j)
        b.box(i * 6.6, 0.05, j * 6.6, 8, 0.25, 8, 0x689054)
        b.floor(i * 6.6, 0.31, j * 6.6, 8, 8, 0x80c592, 3, 8)
        tree(b, i * 6, j * 6, 7 + 5 * u, u, 0.32)
        tree(b, i * 9, j * 4.2, 4 + 2 * q, q, 0.32)
      }
    bench(b, -3.6, -2.2)
    bench(b, 3.6, -2.2)
    if (t === 'park') {
      basin(b)
      obs(0, 0, 5.62, 5.62, 2)
    } else shelter(b, a, curb, obs)
  } else if (t === 'power' && a.generator) {
    if (a.generator === 'wind') windStation(b, false, obs)
    else heatPlant(b, false, obs)
  } else if (t === 'water') {
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        b.beam([i * 5, 0, j * 5], [i * 5, 3, j * 5], 4.9, grey, 20)
        b.beam([i * 5, 3, j * 5], [i * 5, 3.1, j * 5], 4.5, 0x2b9eaf, 20)
        b.box(i * 5, 3.25, j * 5, 9.8, 0.28, 0.38, iron)
      }
    b.box(0, 0, 0, 1.3, 5, 21, cream)
    obs(0, 0, 19, 19, 5)
  } else {
    let H = 6 + 2.2 * l
    b.box(-1, 0.05, 0, 15.7, H, 16, 0xe7d8d2, 13, 1, H / 13)
    for (let j of [-1, 1]) pitched(b, -1, 4 * j, 16.35, 8, H + 0.11, slate, 1.44)
    b.wall(-1, 3.15, 8.05, 6, 1.5, 0, white, 54)
    for (let i = 0; i < (t === 'power' ? 2 : 1); i++) {
      let h = t === 'power' ? 31 + i * 6 : 10 + l * 4,
        Z = 5 - i * 10
      b.beam([8.5, 0.05, Z], [8.5, h, Z], 1.55, cream, 10, 0.95)
      for (let j = 0; j < 3; j++)
        b.beam([8.5, h - 2 - 4 * j, Z], [8.5, h - 0.12 - 4 * j, Z], 1.23, 0xc64832, 10)
    }
    obs(0, 0, 20, 16, H + 4)
  }
}
// All nearby stations share one set of benches, lift doors and canopy trim.
// Keep the display radius independent of city size. No vertex data is
// duplicated when a new platform opens.
function fittings(mat, platforms) {
  const b = new Batch()
  const box = b.box.bind(b)
  for (let q of [-1, 1]) {
    box(0, 0.62, 1.72 * q, 23.9, 0.023, 0.1, cream)
    box(0, 4.168, 2.03 * q, 22, 0.34, 0.107, teal)
    box(0, 4.34, 3.813 * q, 20, 0.12, 0.19, 0xfffbd8, 5, 1, 1, cream, 5)
    box(-1.56, 1.47, 5.58 * q, 19.48, 0.074, 0.076, iron)
    box(-1.56, 1.08, 5.58 * q, 19.48, 0.041, 0.063, iron)
    for (let x of [-10.85, -4.83, 0.32, 4.26, 10.85]) {
      box(x, 0.6, 5.58 * q, 0.087, 1.064, 0.061, slate)
    }
    for (let x of [0.32, 4.26]) box(x, 1.45, 5.12 * q, 0.084, 3.05, 0.056, slate)
    box(2.3, 1.804, q * 5.131, 4.97, 1.3, 0.045, 0x22465b)
    box(-2.67, 1.05, 4.61 * q, 3.74, 0.1, 0.598, 0x557683)
    box(-2.67, 1.18, 4.89 * q, 3.74, 0.49, 0.12, teal)
    for (let x of [-4.008, -1.31]) box(x, 0.61, 4.61 * q, 0.12, 0.44, 0.48, iron)
    box(9.64, 0.61, 8.46 * q, 1.85, 2.58, 0.14, slate)
    box(9.64, 0.635, 8.36 * q, 1.55, 2.26, 0.08, 0xcbd4d1)
    box(9.64, 0.64, 8.29 * q, 0.038, 2.22, 0.028, slate)
    box(9.64, 3.034, 8.36 * q, 0.473, 0.096, 0.052, 0xffd685)
    for (let x of [8.33, 10.97]) {
      box(x, 0.6, 7.13 * q, 0.085, 3.99, 2.63, 0x546571)
    }
  }

  const geo = b.cityMesh(mat).geometry
  const furniture = new T.InstancedMesh(geo, mat, platforms.length)
  furniture.frustumCulled = false
  furniture.instanceMatrix.setUsage(T.DynamicDrawUsage)
  furniture.count = 0
  furniture.visible = false
  const transform = new T.Matrix4()
  let priorX, priorZ, priorRadius
  furniture.userData.sync = (x, z, walking, light) => {
    const radius = walking ? (light ? 47 : 64) : 0
    if (radius === priorRadius && (!radius || (x - priorX) ** 2 + (z - priorZ) ** 2 < 16)) return
    priorX = x
    priorZ = z
    priorRadius = radius
    let n = 0
    if (radius)
      for (const p of platforms) {
        if ((x - p.x) ** 2 + (z - p.z) ** 2 > radius * radius) continue
        transform.makeRotationY(p.dx ? 0 : pi / 2)
        transform.setPosition(p.x, p.H, p.z)
        furniture.setMatrixAt(n++, transform)
      }
    furniture.visible = n > 0
    furniture.count = n
    if (n) {
      furniture.instanceMatrix.clearUpdateRanges()
      furniture.instanceMatrix.addUpdateRange(0, n * 16)
      furniture.instanceMatrix.needsUpdate = true
    }
  }
  return furniture
}
function railway(mat, c, s) {
  const platforms = []

  const b = new Batch()
  const ranges = []
  // Store both sets of indices in one buffer and select a set per segment.
  // The line stays continuous when its neighboring stations switch detail levels.
  let start = 0,
    vertexStart = 0
  function section(cheap, rx = 12, rz = 12) {
    const mid = b.index.length
    cheap()
    const bounds = boxFor(b, vertexStart, 4)
    vertexStart = b.pos.length
    ranges.push({ start, mid, end: b.index.length, x: b.x, z: b.z, rx, rz, active: -1, bounds })
    start = b.index.length
  }
  const { buffers } = corridors(s.tracks, L)
  let aligned = new Set()
  for (let [index, tr] of s.tracks.entries()) {
    const { a, dx, dz, len } = tr,
      D = len * L,
      H = dx ? 7 : 14
    b.move(a.x * L + (dx * D) / 2, a.z * L + (dz * D) / 2)
    let box = (x, y, z, w, h, d, color, finish = 0, soffit = 0) =>
      b.box(
        x * dx + z * dz,
        y,
        x * dz + z * dx,
        dx ? w : d,
        h,
        dx ? d : w,
        color,
        finish,
        1,
        1,
        color,
        soffit
      )
    // Leave the full two-car train on rails at either terminus.
    const start = buffers[index] & 1 ? 13 : 0,
      end = buffers[index] & 2 ? 13 : 0
    const shifted = (end - start) / 2,
      deck = D + start + end
    box(shifted, H - 1, 0, deck, 1, 4.5, 0xb5b5b0, 56, dx ? 57 : 58)
    for (let i of [-1, 1]) {
      // Inverted channel girders without the buried top or hidden ends.
      const u = shifted * dx + i * 1.62 * dz,
        v = shifted * dz + i * 1.62 * dx
      for (const q of [-1, 1])
        b.wall(
          u + q * 0.13 * dz,
          H - 1.27,
          v + q * 0.13 * dx,
          deck,
          0.27,
          dx ? (q > 0 ? 0 : pi) : (q * pi) / 2,
          0x5d6c72
        )
      b.floor(u, H - 1.26, v, dx ? deck : 0.36, dx ? 0.36 : deck, 0x778084)
      box(shifted, H, i * 0.75, deck, 0.18, 0.16, iron)
      box(shifted, H, i * 2.23, deck, 0.42, 0.15, grey)
    }
    for (let i = 0; i < len; i++) {
      let x = -D / 2 + L * (i + 0.5)
      for (let k of [-1, 1]) box(x, 0, 5.5 * k, 0.89, H, 0.88, 0xb5b3ad, 59)
      box(x, H - 1.6, 0, 1.5, 0.75, 11.7, grey, 56, 56)
    }
    section(
      () => {
        box(shifted, H - 1, 0, deck, 1.25, 4.72, 0xabaeaf)
        for (let i = 0; i < len; i += 3) {
          let off = -D / 2 + L * (i + 0.5)
          for (let k of [-1, 1]) {
            const x = dx * off + dz * 5.5 * k,
              z = dz * off + dx * 5.5 * k
            b.wall(x, 0, z, 1.07, H, 0, 0xa1a6a6)
            b.wall(x, 0, z, 1.07, H, pi * 0.5, 0xa1a6a6)
          }
        }
      },
      dx ? D / 2 : 6,
      dz ? D / 2 : 6
    )
    for (let t of [a, tr.b]) {
      if (aligned.has(key(t.x, t.z) + dx)) continue
      aligned.add(key(t.x, t.z) + dx)
      aligned.add(t)
      b.move(t.x * L, t.z * L)
      const board =
        t.x === 6 && t.z === 8
          ? 64
          : t.z === 0
            ? t.x === 0
              ? 43
              : t.x === 6
                ? 44
                : t.x === -6
                  ? 45
                  : 46
            : 46
      for (let q of [-1, 1]) {
        box(0, H - 0.4, 3.62 * q, 23.96, 1, 4.1, grey, 56, dx ? 57 : 58)
        box(0, H + 4.5, 3.86 * q, 22, 0.35, 4, 0xcee1e0)
        box(0, H + 0.6, 2.06 * q, 23.89, 0.035, 0.29, 0xffc853)
        for (let k = -9; k <= 9; k += 6) box(k, H + 0.6, 5.34 * q, 0.2, 4, 0.2, iron)
        box(dx ? 9.64 : -9.64, 0, 9.68 * q, 2.72, H + 4.7, 2.37, 0x899ba4)
        box(dx ? 9.64 : -9.64, H - 0.32, 7.025 * q, 2.72, 0.91, 3.1, grey)
        box(dx ? 9.64 : -9.64, H + 4.5, 7.025 * q, 2.72, 0.27, 3.1, grey)
        const entry = (side, y, w, h, col, k = 0) =>
          b.wall(
            dx ? 9.64 : q * side,
            y,
            dx ? q * side : -9.64,
            w,
            h,
            dx ? (q > 0 ? pi : 0) : (-q * pi) / 2,
            col,
            k
          )
        entry(8.46, 0.01, 1.92, 2.62, iron)
        entry(8.42, 0.01, 1.68, 2.38, 0xbbc8ce)
        entry(8.38, 0.01, 0.036, 2.39, slate)
        entry(8.44, 2.75, 2.68, 0.67, white, board)
      }
      for (let q of [-1, 1])
        for (let facing of [-1, 1]) {
          let offset = q * (facing > 0 ? 5.177 : 5.089)
          b.wall(
            dz * offset + dx * 2.3,
            H + 1.83,
            dx * offset - dz * 2.3,
            4.91,
            1.24,
            dx ? (q * facing > 0 ? 0 : pi) : (q * facing * pi) / 2,
            white,
            board
          )
        }
      section(() => {
        box(0, H - 0.4, 0, 21, 1, 11.5, grey)
        for (let q of [-1, 1]) {
          box(0, H + 4.5, 3.86 * q, 22, 0.44, 4, 0xcee1e0)
          box(dx ? 9.64 : -9.64, 0, 9.68 * q, 2.72, H + 4.7, 2.37, 0x899ba4)
          box(dx ? 9.64 : -9.64, H - 0.32, 7.025 * q, 2.72, 0.91, 3.1, grey)
        }
      })
      platforms.push({ x: b.x, z: b.z, dx, H })
    }
  }
  for (let t of Object.values(c.map))
    if (t.station && !aligned.has(t)) {
      b.move(t.x * L, t.z * L)
      b.box(6, 0, 0, 1.2, 5, 2, teal)
      b.wall(6, 3, 1.03, 3, 0.75, 0, white, 46)
      section(() => b.wall(6, 0, 0, 2, 5, 0, teal))
    }
  const mesh = b.cityMesh(mat),
    g = mesh.geometry,
    index = g.index
  const extras = platforms.length ? fittings(mat, platforms) : null
  if (extras) mesh.add(extras)
  mesh.userData.free = () => {
    mesh.geometry.dispose()
    if (extras) {
      extras.geometry.dispose()
      extras.dispose()
    }
  }
  const saved = index.array.slice()
  index.setUsage(T.DynamicDrawUsage)
  if (!saved.length) mesh.visible = false
  mesh.userData.sync = (x, z, radius, limit, walking, light, visible) => {
    extras?.userData.sync(x, z, walking, light)
    let dirty = false
    for (const part of ranges) {
      const dx = Math.max(0, Math.abs(x - part.x) - part.rx)
      const dz = Math.max(0, Math.abs(z - part.z) - part.rz)
      const d = dx * dx + dz * dz
      const level = d > limit * limit || (visible && !visible(part.bounds)) ? 0 : d > radius * radius ? 1 : 2
      if (level !== part.active) {
        dirty = true
        part.active = level
      }
    }
    if (!dirty) return
    let used = 0
    for (const part of ranges) {
      if (!part.active) continue
      const slice =
        part.active === 2 ? saved.subarray(part.start, part.mid) : saved.subarray(part.mid, part.end)
      index.array.set(slice, used)
      used += slice.length
    }
    g.setDrawRange(0, used)
    mesh.visible = used > 0
    if (used) {
      index.clearUpdateRanges()
      index.addUpdateRange(0, used)
      index.needsUpdate = true
    }
  }
  return mesh
}
// Spatial batches. Only touched districts and roads sharing an edge rebuild after a change.
const chunks = new Map(),
  side = 6
// Keep distant districts in a single vertex buffer. When a district switches
// detail level, only the index list changes, never the vertex attributes.
let distant = null,
  currentRail = null
function makeDistant(mat) {
  let list = [...chunks.values()].filter((ch) => ch.low.geometry.index.count > 0)
  const geo = mergeGeometries(list.map((ch) => ch.low.geometry)),
    index = geo.index
  const indices = index.array.slice()
  let pos = 0
  for (let ch of list) {
    ch.slice = indices.subarray(pos, (pos += ch.low.geometry.index.count))
  }
  geo.computeBoundingSphere()
  index.setUsage(T.DynamicDrawUsage)
  const mesh = new T.Mesh(geo, mat)
  return {
    mesh,
    sync() {
      let count = 0
      for (let ch of list)
        if (ch.active) {
          index.array.set(ch.slice, count)
          count += ch.slice.length
        }
      geo.setDrawRange(0, count)
      mesh.visible = count > 0
      index.clearUpdateRanges()
      if (count) index.addUpdateRange(0, count)
      index.needsUpdate = true
    }
  }
}
let neighborhood, currentCity, fountains
export function cityModel(c, s, mat, old, compact = true) {
  if (old) {
    old.removeFromParent()
  }
  const root = new T.Group(),
    blocks = new Map()
  currentCity = c
  neighborhood = old?.userData.homes || doorsteps(mat)
  root.userData.homes = neighborhood
  neighborhood.reset()
  fountains = old?.userData.fountains || fountainKits(mat)
  root.userData.fountains = fountains
  fountains.reset()
  root.add(neighborhood.root, fountains.group)
  let dirty = false
  for (let minX = xmin; minX <= xmax; minX += side)
    for (let minZ = zmin; minZ <= zmax; minZ += side) {
      let id = key(minX, minZ),
        hash = compact ? 'uv' : ''
      for (let x = minX - 1; x <= minX + side; x++)
        for (let z = minZ - 1; z <= minZ + side; z++) {
          let a = at(c, x, z)
          if (x === 6 && z === 8 && c.freight) hash += 'pier'
          hash += a
            ? a.t +
              a.l +
              (a.generator || '') +
              (a.wing ? 'w' : '') +
              (a.station ? 's' : '') +
              (a.arterial ? 'a' : '')
            : '_'
          if (a?.t === 'bus') {
            const curb = s.info[key(x, z)].curb
            hash += curb ? key(curb.x, curb.z) : '-'
          }
        }
      let ch = chunks.get(id)
      if (ch?.hash !== hash) {
        dirty = true
        if (ch) {
          ch.hi.geometry.dispose()
          ch.low.geometry.dispose()
        }
        ch = makeChunk(minX, minZ, c, mat, s, compact)
        ch.hash = hash
        chunks.set(id, ch)
      }
      root.add(ch.hi, ch.low)
      for (let [id, arr] of ch.blocks) blocks.set(id, arr)
    }
  if (dirty || !distant) {
    distant?.mesh.geometry.dispose()
    distant = makeDistant(mat)
    distant.sync()
  }
  root.add(distant.mesh)
  const railKey =
    Object.values(c.map)
      .filter((a) => a.station)
      .map((a) => key(a.x, a.z))
      .join(';') +
    '|' +
    s.tracks.map((t) => key(t.a.x, t.a.z) + ',' + t.dx + ',' + t.len).join(';')
  if (!old || old.userData.railKey !== railKey) {
    old?.userData.rail.userData.free()
    currentRail = railway(mat, c, s)
  } else currentRail = old.userData.rail
  root.userData.railKey = railKey
  root.userData.rail = currentRail
  root.add(currentRail)
  return { mesh: root, blocks }
}
export function fidelity(
  x,
  z,
  walking,
  lightweight = false,
  bake = false,
  zoom = 300,
  eco = false,
  visible = null
) {
  const near = eco
    ? walking
      ? 61
      : 93
    : walking
      ? lightweight
        ? 94
        : 208
      : lightweight
        ? 140
        : zoom > 650
          ? 200
          : 370
  const edge = bake ? 490 : eco && walking ? 335 : walking ? (lightweight ? 490 : 720) : Infinity
  fountains.sync(currentCity, x, z, !bake && walking ? (eco ? 17 : lightweight ? 21 : 31) : 0)
  neighborhood.sync(currentCity, x, z, !bake && walking ? (eco ? 11 : lightweight ? 16 : 23) : 0)
  currentRail.userData.sync(x, z, near + 20, edge, walking, lightweight || eco, bake ? null : visible)
  let changed = false
  for (let ch of chunks.values()) {
    let d = Math.hypot(
      Math.max(0, Math.abs(ch.x - x) - side * L * 0.5),
      Math.max(0, Math.abs(ch.z - z) - side * L * 0.5)
    )
    const inside = d < edge && (bake || !visible || visible(ch.bounds))
    ch.hi.visible = inside && d < near
    if (ch.hi.visible && ch.fittings) {
      const nearDoor =
        bake || (walking && d < (eco ? 24 : lightweight ? 42 : 92)) || (!walking && zoom < 194 && d < 64)
      ch.hi.geometry.setDrawRange(0, nearDoor ? Infinity : ch.mainCount)
    }
    let active = inside && d >= near
    ch.low.visible = bake && active
    if (!bake && active !== ch.active) {
      ch.active = active
      changed = true
    }
  }
  if (changed) distant.sync()
  distant.mesh.visible = !bake && distant.mesh.geometry.drawRange.count > 0
}
function makeChunk(minX, minZ, c, mat, s, compact) {
  const b = new Batch(),
    far = new Batch(),
    blocks = new Map()
  for (let z = minZ; z < minZ + side; z++)
    for (let x = minX; x < minX + side; x++)
      if (land(x, z)) {
        b.move(x * L, z * L)
        let a = at(c, x, z)
        const obs = (u, v, w, d, h) => {
          let k = key(x, z)
          if (!blocks.has(k)) blocks.set(k, [])
          blocks.get(k).push({ x: x * L + u, z: z * L + v, w: w / 2, d: d / 2, h })
        }
        far.move(x * L, z * L)
        if (!a) {
          b.floor(0, 0, 0, L, L, 0x9bcf9b, 3, 22)
          far.floor(0, 0, 0, 24, 24, 0x9bcf9b, 3, 22)
          if (rand(x, z) > 0.4)
            far.wall(rand(x, 1) * 11 - 5, 0, rand(2, z) * 11 - 5, 7, 8, rand(x, z) * Math.PI, 0xd3faba, 4)
          for (let j = 1; j <= Math.floor(rand(x, z) * 4); j++)
            tree(b, rand(x, z, j) * 18 - 9, rand(x, z, -j) * 18 - 9, 3 + rand(z, x, j) * 7, rand(x + j, z))
        } else if (a.t === 'road') {
          const axis = road(b, c, a, tree, rand)
          far.floor(0, 0, 0, 24, 24, 0xe7e3d7, 76 + axis, 4)
          far.floor(0, 0.05, 0, 10, 10, a.arterial ? 0x386989 : slate, 79 + axis)
          for (let [i, j] of dirs)
            if (at(c, x + i, z + j)?.t === 'road')
              far.floor(i * 8, 0.06, j * 8, i ? 8 : 10, i ? 10 : 8, slate, 79 + axis)
        } else {
          const isTower =
            (a.t === 'r' && a.l > 1) || (a.t === 'c' && a.l > 0) || a.t === 'hospital' || a.t === 'school'
          const profile = isTower ? silhouette(a) : null
          const face = profile?.civic
            ? [
                [0, 1],
                [1, 0],
                [-1, 0],
                [0, -1]
              ].find(([u, v]) => at(c, x + u, z + v)?.t === 'road')
            : null
          lot(b, a, obs, profile, s.info[key(a.x, a.z)].curb, face)
          if (a.t === 'power' && a.generator) {
            far.floor(0, 0, 0, 24, 24, 0xc6c7c3)
            if (a.generator === 'wind') windStation(far, true)
            else heatPlant(far, true)
          } else if (profile) {
            far.floor(0, 0, 0, 24, 24, 0xc6c7c3)
            distantTower(far, profile)
          } else if (['park', 'bus'].includes(a.t)) {
            far.floor(0, 0, 0, 24, 24, 0x649859)
            tree(far, 3, 3, 10, 0.7)
          } else {
            far.floor(0, 0, 0, 24, 24, 0xc6c7c3)
            let cells = blocks.get(key(x, z)) || [],
              h = Math.max(3, ...cells.map((k) => k.h)) - 1
            let skin = a.t === 'i' ? 13 : a.t === 'r' ? 12 : a.t === 'c' && a.l >= 3 ? 10 : 11
            far.box(0, 0.01, 0, 18, h, 17, 0xe7e5de, skin, 1, h / 13, a.t === 'r' && a.l === 1 ? slate : grey)
          }
        }
        if (land(x + 1, z) && land(x - 1, z) && land(x, z + 1) && land(x, z - 1)) continue
        for (let [i, [u, v]] of dirs.entries())
          if (!land(x + u, z + v)) {
            if ((x === 7 && z === 0 && u === 1) || (x === xmin && z === 0 && u === -1)) continue
            far.wall(12 * u, -1.6, 12 * v, 24, 1.76, pi / 2 - (i * pi) / 2, 0x989990)
            b.wall(12 * u, -3, 12 * v, 24, 3.19, pi / 2 - (i * pi) / 2, 0x9b9b91, 2, 5, 1)
            if (x === 6 && z === 8 && u === 1 && c.freight) continue
            b.box(11.86 * u, 0.08, 11.86 * v, u ? 0.34 : 24, 0.32, u ? 24 : 0.34, grey)
            b.box(11.86 * u, 1, 11.86 * v, u ? 0.1 : 24, 0.12, u ? 24 : 0.1, iron)
            for (let j = -10; j < 12; j += 4)
              b.box(11.86 * u + j * v, 0, 11.86 * v + j * u, 0.1, 1, 0.1, iron)
          }
      }
  const mainCount = b.index.length
  if (b.fittings) for (const i of b.fittings) b.index.push(i)
  return {
    mainCount,
    fittings: !!b.fittings,
    bounds: boxFor(b).union(boxFor(far)),
    hi: b.cityMesh(mat, compact),
    low: far.cityMesh(mat),
    blocks,
    x: (minX + (side - 1) / 2) * L,
    z: (minZ + (side - 1) / 2) * L
  }
}
export function surroundings(mat) {
  let b = new Batch()
  // Low bay + common terrain + close bay share one contiguous index buffer.
  // Slide the draw range at viewing distance. No second draw call or buffer upload.
  harbor(b, tree, false)
  const common = b.index.length
  // Ridges rise behind the bay. The outer district recedes into sea haze.
  for (let s = 0; s < 3; s++) {
    let R = 1280 + 216 * s,
      slices = [192, 112, 80][s]
    let pt = (i, j) => {
      let a = ((i % slices) * pi * 2) / slices,
        r = R + j * 90 + 46 * Math.sin(a * 14) + 23 * Math.cos(a * 8 + 1.7)
      let h =
        128 +
        46 * Math.sin(7 * a + s) +
        22 * Math.sin(19 * a) +
        39 * s +
        14 * rand(i % slices, s) +
        23 * Math.sin(a * 4)
      return [r * Math.cos(a) - 50, j === 1 ? h : j === 2 ? h * 0.62 : -6, r * Math.sin(a)]
    }
    for (let i = 0; i < slices; i++)
      for (let j = 0; j < (s === 0 ? 3 : 1); j++)
        b.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), [0x48736c, 0x4a6a74, 0x7394a5][s], 8)
  }
  // A distant strip of suburbs beyond the northern and western development boundaries.
  b.floor(-390, -0.2, -792, 1270, 356, 0x82ad86, 3, 54)
  b.floor(-1098, -0.2, 0, 297, 1300, 0x82ad86, 3, 48)
  b.floor(-1030, 0.03, 0, 164, 10, slate)
  for (let j = 0; j < 185; j++) {
    let x = j % 2 ? -961 - rand(j, 4) * 139 : -928 + rand(j, 5) * 1152,
      z = j % 2 ? rand(j, 6) * 1066 - 540 : -638 - rand(j, 7) * 138,
      h = 6 + rand(j, 8) ** 3 * 59
    b.box(x, -1, z, 18, h, 19, 0xb7cbd2, j % 3 ? 11 : 10, 1, h / 14)
  }
  crossing(b)
  b.move(201, 0)
  for (let i of [-1, 1]) {
    b.box(0, 0.17, 39 * i, 43, 0.95, 0.16, iron)
    b.box(-21, 0.17, 25.5 * i, 0.13, 0.95, 27, iron)
    bench(b, -9, 23 * i, 0.18)
    for (let k of [-1, 1]) tree(b, 16 * k, 22 * i, 6, 0.6, 0.17)
  }
  // Railings and the closed boarding gate leave a view of the marina.
  for (let s of [-1, 1]) {
    const mid = s > 0 ? 24 : -16.5
    const length = s > 0 ? 30 : 45
    b.box(21, 0.16, mid, 0.22, 0.13, length, iron)
    b.box(21, 1.08, mid, 0.15, 0.09, length, iron)
    for (let y of [0.49, 0.74]) b.box(21, y, mid, 0.035, 0.035, length, 0xb5bfc1)
    for (let k = 0; k <= length; k += 3) b.box(21, 0.23, mid - length / 2 + k, 0.079, 0.89, 0.079, iron)
    b.box(21, 0.17, 7.5 + s * 1.5, 0.28, 1.08, 0.27, teal)
    b.box(21, 1.25, 7.5 + s * 1.5, 0.29, 0.16, 0.28, white)
    b.box(21, 0.34, 7.5 + s * 0.75, 0.093, 0.76, 1.46, teal)
  }
  b.floor(-21, 0.182, 0, 2.4, 23.7, cream, 2, 4)

  b.box(0, -2, 0, 43, 2.15, 79, 0xb9b6a9)
  b.floor(0, 0.17, 0, 42, 78, cream, 2, 4)
  for (let q of [-1, 1])
    for (let j of [-1, 1]) b.beam([q * 9, 0, j * 15], [q * 3, 35, 0], 1.19, cream, 5, 0.61)
  // Low boarding island, with a gap between the floor and the suspended cabins.
  b.box(-7.68, 0.15, 0, 9.94, 0.9, 6.64, slate, 0, 1, 1, cream)
  for (let j = 0; j < 5; j++)
    b.box(-12.87 - j * 0.34, 0.17, 0, 0.35, (5 - j) * 0.17, 3.38, grey, 0, 1, 1, cream)
  for (let q of [-1, 1]) {
    b.box(-9.6, 1.05, q * 3.15, 6.22, 0.07, 0.09, iron)
    b.box(-9.6, 1.95, q * 3.15, 6.22, 0.08, 0.09, teal)
    for (let i = 0; i < 6; i++) b.box(-12.65 + 1.2 * i, 1.06, q * 3.15, 0.064, 0.88, 0.064, iron)
    b.box(-6.41, 1.05, q * 2.32, 0.13, 0.51, 1.67, teal)
  }
  b.box(-7.41, 1.056, 0, 0.29, 0.007, 6.1, 0xf8c44c)
  b.beam([-6, 35, 0], [6, 35, 0], 2.7, 0xe9543b, 16)
  for (let j of [-1, 1]) {
    b.box(0, 0, j * 30, 12, 3.85, 9, white, 31)
    pitched(b, 0, j * 30, 13, 10, 4, teal)
  }
  const extra = b.index.length
  platform(b)
  harbor(b, tree, true)
  let wheel = new Batch()
  for (let q of [-1, 1]) {
    wheel.beam([q * 2.1, 0, 0], [q * 2.53, 0, 0], 3.35, white, 24)
    wheel.beam([q * 5.86, 0, 0], [q * 6.092, 0, 0], 2.81, cream, 32)
    wheel.beam([q * 6.092, 0, 0], [q * 6.24, 0, 0], 2.58, teal, 32)
    wheel.beam([q * 6.24, 0, 0], [q * 6.312, 0, 0], 1.73, white, 24)
    wheel.beam([q * 6.312, 0, 0], [q * 6.49, 0, 0], 1.47, 0xf39b44, 24, 1.13)
  }
  for (let i = 0; i < 36; i++) {
    let a = (2 * pi * i) / 36,
      da = pi / 18,
      p = (s, k, r) => [s * 2.3, Math.cos(k) * r, Math.sin(k) * r]
    for (let j of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const t = a + (da * k) / 5
        const light = (l, r) => p(j * 1.126, t + l * 0.0038, r)
        wheel.quad(light(-1, 30.82), light(1, 30.82), light(1, 31.086), light(-1, 31.086), 0xffebc0, 5)
      }
      if (i % 3 === 0) wheel.beam(p(j, a, 2.96), p(j, a + da, 28.98), 0.069, 0xc8664f, 3)
      wheel.beam(p(j, a, 0), p(j, a, 31), 0.092, cream, 3)
      for (let r of [29, 31]) wheel.beam(p(j, a, r), p(j, a + da, r), 0.29, j === 1 ? 0xe9543e : white, 4)
      wheel.beam(p(j, a, 29), p(j, a + da, 31), 0.14, white, 3)
    }
    if (i % 2 === 0) wheel.beam(p(-1, a, 29), p(1, a + da, 29), 0.092, cream, 3)
    wheel.beam(p(-1.154, a, 31), p(-0.91, a, 31), 0.266, 0xd04834, 6)
    wheel.beam(p(-2.018, a, 31), p(1, a, 31), 0.12, iron, 6)
  }
  const env = b.cityMesh(mat),
    end = b.index.length
  env.userData.range = (near) => env.geometry.setDrawRange(near ? common : 0, near ? end - common : extra)
  env.userData.range(false)
  return { env, wheel: wheel.mesh(mat) }
}
export function fleet(batch, n, colors, paint) {
  const geo = batch.geo()
  geo.setAttribute(
    'motion',
    new T.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  )
  let m = new T.InstancedMesh(geo, paint, n)
  for (let i = 0; i < n; i++) m.setColorAt(i, new T.Color(colors[i % colors.length]))
  m.frustumCulled = false
  m.count = 0
  return m
}
export function life(root, U) {
  const paint = bodyPaint(U.fleet.value, U)
  const colors = [0xffffff, 0xa1bbc2, 0x6896c6, 0xf4877a, 0xf4f1e1, 0x5a6a7a, 0xfdfdfd, 0xe0bc5e]
  const palette = colors.map((c) => new T.Color(c))
  const cars = fleet(exterior('auto'), 60, colors, paint),
    smallCars = fleet(exterior('auto', true), 60, colors, paint),
    trains = fleet(exterior('rail'), 120, [white], paint),
    smallTrains = fleet(exterior('rail', true), 120, [white], paint),
    bus = fleet(exterior('bus'), 6, [white], paint),
    people = crowd(U)
  const groups = [cars, smallCars, trains, smallTrains, bus, ...people.groups]
  root.add(...groups)
  let paths = [],
    town,
    walkers = [],
    trainsOnLine,
    freightTrain,
    distantFreight,
    lastUpdate = 0
  const dummy = new T.Object3D()
  let camera, forward, lite, ride, carLimit, trainLimit
  function put(m, x, y, z, angle, scale = 1, serial = 0, turn = 0, brake = 0, route = 0) {
    if (forward) {
      const X = x - camera.x,
        Z = z - camera.z,
        d2 = X * X + Z * Z
      if (d2 > (m === trains || m === freightTrain ? 420 ** 2 : (lite ? 200 : 345) ** 2)) return
      if (
        !(ride && d2 < 90 * 90) &&
        X * forward.x + Z * forward.z + (y - camera.y) * forward.y < -10 - 0.2 * Math.sqrt(d2)
      )
        return
    }
    if (m === cars || m === trains || m === freightTrain) {
      const d = (x - camera.x) ** 2 + (z - camera.z) ** 2 + (y - camera.y) ** 2
      if (m === cars) {
        if (d > carLimit) m = smallCars
        m.setColorAt(m.count, palette[serial % palette.length])
      } else if (d > trainLimit) m = m === freightTrain ? distantFreight : smallTrains
    }
    m.geometry.attributes.motion.setXYZ(m.count, turn, brake, route)
    dummy.position.set(x, y, z)
    dummy.rotation.y = angle
    dummy.scale.setScalar(scale)
    dummy.updateMatrix()
    m.setMatrixAt(m.count++, dummy.matrix)
  }
  function setup(c, s) {
    trainsOnLine = corridors(s.tracks, L)
    if (c.freight) {
      assignCargo(trainsOnLine.lines, s)
      if (!freightTrain && s.cargo.loads) {
        freightTrain = fleet(freightCar(), 120, [white], paint)
        distantFreight = fleet(freightCar(true), 120, [white], paint)
        groups.push(freightTrain, distantFreight)
        root.add(freightTrain, distantFreight)
      }
    }
    paths = assignFleet(c, s, paths)
    town = c
    walkers = walkways(c, paths, walkers)
  }

  function update(time, s, hiddenTrack, driver, eye, dir, lightweight, eco) {
    camera = eye
    forward = dir
    lite = lightweight
    ride = driver
    carLimit = (eco ? 67 : lite ? 98 : 158) ** 2
    trainLimit = (eco ? 85 : lite ? 133 : 220) ** 2
    for (let m of groups) m.count = 0
    const dt = Math.min(0.1, time - lastUpdate)
    driveFleet(paths, time, dt, driver)
    lastUpdate = time
    for (let i = 0; i < paths.length; i++) {
      const v = paths[i]
      if (eco && !v.bus && i % 2) continue
      if (!driver || (v.x - driver.x) ** 2 + (v.z - driver.z) ** 2 > (v.bus ? 6.97 : 4.28) ** 2)
        put(v.bus ? bus : cars, v.x, 0.065, v.z, v.yaw, 1, i, v.turn || 0, v.brake ? 1 : 0, v.line || 0)
    }
    people.update(town, walkers, time, dt, eye, dir, lite, eco)
    const { lines, owner } = trainsOnLine
    const riding = owner[hiddenTrack]
    for (let i = 0; i < Math.min(60, lines.length); i++) {
      // One exterior represents the two-car set carrying the player, so hide
      // the whole line, including at a stop where the active segment changes.
      if (riding === i) continue
      const line = lines[i],
        { x, z, dx, dz } = line
      const clock = time + 12 + ((i * 31.37) % line.seconds)
      const cycle = clock % (2 * line.seconds)
      const cargo = cargoRun(line, Math.floor(clock / (2 * line.seconds)), town.freq)
      const pos = trainOffset(line, cycle)
      for (let j of [-6.14, 6.14])
        put(
          cargo ? freightTrain : trains,
          x + dx * (pos + j),
          dx ? 7.1 : 14.1,
          z + dz * (pos + j),
          (dx ? pi / 2 : 0) + (j < 0 ? pi : 0),
          1,
          0,
          0,
          cycle > line.seconds === j > 0 ? 1 : 0
        )
    }
    for (let m of groups) {
      m.visible = m.count > 0
      if (m.visible) {
        m.instanceMatrix.needsUpdate = true
        m.geometry.attributes.motion.needsUpdate = true
      }
      if (m.visible && (m === cars || m === smallCars)) m.instanceColor.needsUpdate = true
    }
  }
  return {
    setup,
    update,
    vehicles: () => paths,
    walkers: () => walkers,
    closeCount: people.count
  }
}
