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
const roof = [0x4b535f, 0x445869, 0x965740, 0x5b5957, 0x4a6377]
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
function tower(b, a, r, w, d, f, skin, obs) {
  const { x, z, t, l } = a,
    H = 4.25 + f * 3.33
  const rim = [0xc4d2dd, 0xfaf2e8, 0xddd8ce, 0x754432][skin]
  const glass = skin === 0
  const tone = [0xc8ebee, 0xfdfefa, 0xfbf7ef, 0xffffff, 0xcedae5][Math.floor(r * 5)]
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
  b.box(0, 4.46, 0, w, H - 4.46, d, tone, 10 + skin, glass ? 1.35 : 1, f / 4, 0x939ba0)
  for (let i of [-1, 1]) for (let j of [-1, 1]) b.box((i * w) / 2, 0.09, (j * d) / 2, 0.32, H, 0.32, rim)
  for (let floor = skin === 2 ? 1 : 4; floor < f; floor += skin === 2 ? 1 : 4) {
    let y = 4.35 + floor * 3.33
    if (skin === 2) {
      for (let i of [-1, 1]) b.box(0, y, i * d * 0.5, w + 0.35, 0.19, 0.94, rim)
    } else b.box(0, y, 0, w + 0.4, 0.32, d + 0.4, glass ? iron : rim)
  }
  if (glass)
    for (let q of [-1, 1]) {
      b.box(q * (w / 2 + 0.06), 4.35, 0, 0.32, H - 4, 1.8, iron)
      b.box(q * 0.29 * w, 4.35, d / 2 + 0.06, 0.18, H - 4, 0.25, grey)
    }
  // Roof service core, parapets, air handlers, aerials.
  for (let q of [-1, 1]) {
    b.box((q * w) / 2, H, 0, 0.25, 0.63, d, rim)
    b.box(0, H, (q * d) / 2, w, 0.63, 0.25, rim)
  }
  b.box(-w * 0.16, H, 0, w * 0.42, 2.25, d * 0.33, 0xcad0cf)
  b.box(-w * 0.16, H + 2.25, 0, w * 0.44, 0.21, d * 0.36, slate)
  for (let j = 0; j < 3; j++) {
    b.box(w * 0.28, H, 3 * j - 3, 2, 0.95, 2.5, cream)
    b.floor(w * 0.28, H + 0.96, 3 * j - 3, 1.5, 1.6, iron)
  }
  if (f >= 14) {
    b.box(-w * 0.11, H + 2, 0, 0.24, 6, 0.24, slate)
    b.box(-w * 0.11, H + 8, 0, 0.1, 5, 0.1, white)
    b.box(-w * 0.11, H + 13, 0, 0.25, 0.35, 0.25, 0xff4020, 5)
  }
  if (t === 'hospital') {
    b.box(0, H + 0.7, d / 2, 4, 0.94, 0.39, 0xf94d45)
    b.box(0, H - 0.8, d / 2, 1, 4, 0.4, 0xea3828)
  }
  if (t === 'school' || t === 'hospital')
    b.wall(0, 5, d / 2 + 0.25, 7, 1.75, 0, white, t === 'school' ? 42 : 41)
  obs(0, 0, w, d, H + 2)
}
function lot(b, a, obs) {
  const { x, z, t, l } = a,
    r = rand(x, z),
    q = rand(x, z, 2)
  let lawn = t === 'park' || (t === 'r' && l === 1) || t === 'bus'
  b.floor(0, 0.045, 0, L, L, lawn ? 0x98ce95 : 0xe6e8e9, lawn ? 3 : 2, lawn ? 17 : 3.6)
  if (t === 'hall') hall(b, obs)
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
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let u = rand(x + i, z, j),
          w = 7.7 + u,
          d = 7.5 + q,
          H = 6.1 + u * 0.55,
          X = i * 5.35,
          Z = j * 5
        b.floor(X, 0.071, Z, 10.1, 10, 0xece6da, 2, 3.2)
        b.box(X, 0.1, Z, w, H, d, 0xfffcf4, 20 + Math.floor(4 * u))
        pitched(b, X, Z, w + 0.72, d + 0.91, H + 0.1, roof[Math.floor(5 * u)], 1.1 + u)
        b.box(X, H - 2.7, Z + j * d * 0.5, w * 0.85, 0.15, 1.2, 0x71665a)
        b.box(X - 2, 0.12, Z + j * 5.56, 5, 0.66, 0.18, 0xc4bcb1)
        tree(b, X + i * 3.9, Z + j * 4.63, 3.4 + 2 * u, u)
        obs(X, Z, w, d, H + 1.3)
      }
  } else if (['c', 'r', 'hospital', 'school'].includes(t)) {
    let f =
      t === 'school' ? 3 : t === 'hospital' ? 5 : Math.round([0, 1, 4, 9, 20][l] + r * [0, 2, 4, 8, 8][l])
    if (l === 4 && x === 1) f = 29
    let skin = t === 'r' ? 2 : !zoned(t) ? 1 : l >= 3 ? 0 : r > 0.55 ? 3 : r < 0.17 ? 0 : 1
    tower(b, a, r, 16.5 + 2.85 * q, 15.7 + 3 * r, f, skin, obs)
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
      b.beam([0, 0.08, 0], [0, 0.55, 0], 2.8, grey, 16)
      b.beam([0, 0.55, 0], [0, 0.57, 0], 2.5, 0x45b6ce, 16)
      b.beam([0, 0.57, 0], [0, 1.8, 0], 0.3, grey)
      b.beam([0, 1.8, 0], [0, 2.03, 0], 1.2, cream, 12)
      obs(0, 0, 5, 5, 2)
    } else {
      for (let j of [-1, 1]) b.box(2 * j, 0, 8, 0.12, 3, 0.12, iron)
      b.box(0, 3, 8, 5, 0.22, 2.8, teal)
      bench(b, 0, 8)
      b.wall(0, 2.33, 9.43, 2.6, 0.65, 0, white, 47)
    }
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
function road(b, c, a) {
  const { x, z } = a,
    ends = dirs.map(([dx, dz]) => at(c, x + dx, z + dz)?.t === 'road')
  const intersection = ends.some((v, i) => v && ends[(i + 1) % 4])
  b.floor(0, 0.018, 0, 24, 24, 0xefece6, 2, 3.4)
  b.floor(0, 0.036, 0, 10, 10, 0xbcbfc5, 1, 7)
  for (let [i, [dx, dz]] of dirs.entries()) {
    if (!ends[i] && !(x === xmin && z === 0 && dx < 0)) continue
    const s = (u, v, w, d, col, y = 0.066, k = 0) =>
      b.floor(u * dx - v * dz, y, u * dz + v * dx, dx ? w : d, dx ? d : w, col, k, 7)
    s(8.5, 0, 7, 10, 0xbcbfc5, 0.036, 1)
    for (let sign of [-1, 1]) {
      s(8.5, 4.54 * sign, 7, 0.13, 0xdedfd8)
      s(8.5, 5.12 * sign, 7, 0.23, 0xd7d4cf, 0.075)
      if (!intersection) s(8.5, 6.3 * sign, 7, 0.22, 0xdaa849)
    }
    s(10.3, 0, 2.9, 0.115, 0xf3c775)
    if (intersection) {
      for (let j = -6; j <= 6; j++) s(6.78, j * 0.71, 2.45, 0.37, 0xeeeae0)
      s(8.72, -2.25, 0.31, 4.38, white)
    } else {
      s(5.1, 0, 2.85, 0.115, 0xf3c775)
      s(0, 4.54, 10, 0.14, white)
      s(0, 6.3, 10, 0.23, 0xdaa849)
    }
  }
  if (intersection) {
    for (let i of [-1, 1]) {
      b.box(5.8 * i, 0, -5.8 * i, 0.17, 5.7, 0.17, iron)
      b.box(3.9 * i, 5.3, -5.8 * i, 4, 0.12, 0.12, slate)
      b.box(2.3 * i, 4.9, -5.8 * i, 1.47, 0.52, 0.34, coal)
      for (let j of [-1, 0, 1])
        b.box(
          2.3 * i + 0.46 * j,
          5,
          -5.8 * i,
          0.31,
          0.31,
          0.38,
          j === -1 ? 0x5af8bd : 0x483835,
          j === -1 ? 5 : 0
        )
    }
    if (!a.station) b.wall(4.9, 3.5, -5.65, 2.8, 0.7, 0, white, 52)
  } else if (ends[0] || ends[1]) {
    let s = ends[0] ? 1 : 0
    for (let q of [-1, 1]) {
      let X = 7.7 * q,
        Z = 7.2 * q
      tree(b, X, Z, 5.3 + rand(x, z, q) * 3, rand(x, z, q))
    }
    let X = s ? -7 : -6,
      Z = s ? 6 : -7
    b.box(X, 0, Z, 0.15, 6.5, 0.15, iron)
    b.box(X + 0.6 * (1 - s), 6.3, Z - 0.6 * s, s ? 0.28 : 1.45, 0.18, s ? 1.45 : 0.28, cream, 5)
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
    box(0, 4.34, 3.813 * q, 20, 0.12, 0.19, 0xfffbd8)
    box(0, 1.47, 5.58 * q, 22.92, 0.074, 0.076, iron)
    box(0, 1.08, 5.58 * q, 22.92, 0.041, 0.063, iron)
    for (let x of [-10.85, -4.83, 0.32, 4.26, 10.85]) {
      box(x, 0.6, 5.58 * q, 0.087, 1.064, 0.061, slate)
    }
    for (let x of [0.32, 4.26]) box(x, 1.45, 5.12 * q, 0.084, 3.05, 0.056, slate)
    box(2.3, 1.804, q * 5.131, 4.97, 1.3, 0.045, 0x22465b)
    box(-2.67, 1.05, 4.61 * q, 3.74, 0.1, 0.598, 0x557683)
    box(-2.67, 1.18, 4.89 * q, 3.74, 0.49, 0.12, teal)
    for (let x of [-4.008, -1.31]) box(x, 0.61, 4.61 * q, 0.12, 0.44, 0.48, iron)
    box(8, 0.61, 5.51 * q, 1.85, 2.58, 0.14, slate)
    box(8, 0.635, 5.413 * q, 1.55, 2.26, 0.08, 0xcbd4d1)
    box(8, 0.64, 5.362 * q, 0.038, 2.22, 0.028, slate)
    box(8, 3.034, 5.413 * q, 0.473, 0.096, 0.052, 0xffd685)
    box(8, 0.04, 5.516 * q, 1.91, 2.72, 0.174, iron)
    box(8, 0.07, 5.405 * q, 1.6, 2.49, 0.075, 0xb2bbc0)
    box(8, 0.07, 5.331 * q, 0.042, 2.49, 0.052, slate)
    box(8, 3.05, 5.515 * q, 2.65, 0.77, 0.13, teal)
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
  let start = 0
  function section(cheap, rx = 12, rz = 12) {
    const mid = b.index.length
    cheap()
    ranges.push({ start, mid, end: b.index.length, x: b.x, z: b.z, rx, rz, active: -1 })
    start = b.index.length
  }
  const { buffers } = corridors(s.tracks, L)
  let aligned = new Set()
  for (let [index, tr] of s.tracks.entries()) {
    const { a, dx, dz, len } = tr,
      D = len * L,
      H = dx ? 7 : 14
    b.move(a.x * L + (dx * D) / 2, a.z * L + (dz * D) / 2)
    let box = (x, y, z, w, h, d, color) =>
      b.box(x * dx + z * dz, y, x * dz + z * dx, dx ? w : d, h, dx ? d : w, color)
    // Leave the full two-car train on rails at either terminus.
    const start = buffers[index] & 1 ? 13 : 0,
      end = buffers[index] & 2 ? 13 : 0
    const shifted = (end - start) / 2,
      deck = D + start + end
    box(shifted, H - 1, 0, deck, 1, 4.5, 0xadafac)
    for (let i of [-1, 1]) {
      box(shifted, H, i * 0.75, deck, 0.18, 0.16, iron)
      box(shifted, H, i * 2.23, deck, 0.42, 0.15, grey)
    }
    for (let i = 0; i < len; i++) {
      let x = -D / 2 + L * (i + 0.5)
      for (let k of [-1, 1]) box(x, 0, 5.5 * k, 0.89, H, 0.88, 0xb5b3ad)
      box(x, H - 1.6, 0, 1.5, 0.75, 11.7, grey)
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
      for (let q of [-1, 1]) {
        box(0, H - 0.4, 3.62 * q, 23.96, 1, 4.1, grey)
        box(0, H + 4.5, 3.86 * q, 22, 0.35, 4, 0xcee1e0)
        box(0, H + 0.6, 2.06 * q, 23.89, 0.035, 0.29, 0xffc853)
        for (let k = -9; k <= 9; k += 6) box(k, H + 0.6, 5.34 * q, 0.2, 4, 0.2, iron)
        box(dx ? 8 : -8, 0, 6.7 * q, 3, H + 4.7, 2.34, 0x899ba4)
      }
      for (let q of [-1, 1])
        for (let facing of [-1, 1]) {
          let offset = q * (facing > 0 ? 5.177 : 5.089)
          let sign = dx && t.z === 0 ? (t.x === 0 ? 43 : t.x === 6 ? 44 : t.x === -6 ? 45 : 46) : 46
          b.wall(
            dz * offset + dx * 2.3,
            H + 1.83,
            dx * offset - dz * 2.3,
            4.91,
            1.24,
            dx ? (q * facing > 0 ? 0 : pi) : (q * facing * pi) / 2,
            white,
            sign
          )
        }
      section(() => {
        box(0, H - 0.4, 0, 21, 1, 11.5, grey)
        for (let q of [-1, 1]) {
          box(0, H + 4.5, 3.86 * q, 22, 0.44, 4, 0xcee1e0)
          box(dx ? 8 : -8, 0, 6.7 * q, 3, H + 4.7, 2.34, 0x899ba4)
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
  mesh.userData.sync = (x, z, radius, limit, walking, light) => {
    extras?.userData.sync(x, z, walking, light)
    let dirty = false
    for (const part of ranges) {
      const dx = Math.max(0, Math.abs(x - part.x) - part.rx)
      const dz = Math.max(0, Math.abs(z - part.z) - part.rz)
      const d = dx * dx + dz * dz
      const level = d > limit * limit ? 0 : d > radius * radius ? 1 : 2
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
export function cityModel(c, s, mat, old) {
  if (old) {
    old.removeFromParent()
  }
  const root = new T.Group(),
    blocks = new Map()
  let dirty = false
  for (let minX = xmin; minX <= xmax; minX += side)
    for (let minZ = zmin; minZ <= zmax; minZ += side) {
      let id = key(minX, minZ),
        hash = ''
      for (let x = minX - 1; x <= minX + side; x++)
        for (let z = minZ - 1; z <= minZ + side; z++) {
          let a = at(c, x, z)
          hash += a ? a.t + a.l + (a.station ? 's' : '') : '_'
        }
      let ch = chunks.get(id)
      if (ch?.hash !== hash) {
        dirty = true
        if (ch) {
          ch.hi.geometry.dispose()
          ch.low.geometry.dispose()
        }
        ch = makeChunk(minX, minZ, c, mat)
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
export function fidelity(x, z, walking, lightweight = false, bake = false, zoom = 300, eco = false) {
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
  currentRail.userData.sync(x, z, near + 20, edge, walking, lightweight || eco)
  let changed = false
  for (let ch of chunks.values()) {
    let d = Math.hypot(
      Math.max(0, Math.abs(ch.x - x) - side * L * 0.5),
      Math.max(0, Math.abs(ch.z - z) - side * L * 0.5)
    )
    ch.hi.visible = d < near
    let active = d >= near && d < edge
    ch.low.visible = bake && active
    if (!bake && active !== ch.active) {
      ch.active = active
      changed = true
    }
  }
  if (changed) distant.sync()
  distant.mesh.visible = !bake && distant.mesh.geometry.drawRange.count > 0
}
function makeChunk(minX, minZ, c, mat) {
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
        b.floor(0, 0, 0, L, L, 0x9bcf9b, 3, 22)
        far.move(x * L, z * L)
        if (!a) {
          far.floor(0, 0, 0, 24, 24, 0x9bcf9b, 3, 22)
          if (rand(x, z) > 0.4)
            far.wall(rand(x, 1) * 11 - 5, 0, rand(2, z) * 11 - 5, 7, 8, rand(x, z) * Math.PI, 0xd3faba, 4)
          for (let j = 1; j <= Math.floor(rand(x, z) * 4); j++)
            tree(b, rand(x, z, j) * 18 - 9, rand(x, z, -j) * 18 - 9, 3 + rand(z, x, j) * 7, rand(x + j, z))
        } else if (a.t === 'road') {
          road(b, c, a)
          far.floor(0, 0.02, 0, 24, 24, 0xe7e3d7, 2, 4)
          far.floor(0, 0.05, 0, 10, 10, slate)
          for (let [i, j] of dirs)
            if (at(c, x + i, z + j)?.t === 'road')
              far.floor(i * 8, 0.06, j * 8, i ? 8 : 10, i ? 10 : 8, slate)
        } else {
          lot(b, a, obs)
          if (['park', 'bus'].includes(a.t)) {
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
            b.wall(12 * u, -3, 12 * v, 24, 3.19, pi / 2 - (i * pi) / 2, 0x9b9b91, 2, 5, 1)
            b.box(11.86 * u, 0.08, 11.86 * v, u ? 0.34 : 24, 0.32, u ? 24 : 0.34, grey)
            b.box(11.86 * u, 1, 11.86 * v, u ? 0.1 : 24, 0.12, u ? 24 : 0.1, iron)
            for (let j = -10; j < 12; j += 4)
              b.box(11.86 * u + j * v, 0, 11.86 * v + j * u, 0.1, 1, 0.1, iron)
          }
      }
  return {
    hi: b.cityMesh(mat),
    low: far.cityMesh(mat),
    blocks,
    x: (minX + (side - 1) / 2) * L,
    z: (minZ + (side - 1) / 2) * L
  }
}
export function surroundings(mat) {
  let b = new Batch()
  // Ridges rise behind the bay. The outer district recedes into sea haze.
  for (let s = 0; s < 3; s++) {
    let R = 1280 + 216 * s
    let pt = (i, j) => {
      let a = (i * pi) / 128,
        r = R + j * 90 + 46 * Math.sin(a * 14) + 23 * Math.cos(a * 8 + 1.7)
      let h =
        128 +
        46 * Math.sin(7 * a + s) +
        22 * Math.sin(19 * a) +
        39 * s +
        14 * rand(i, s) +
        23 * Math.sin(a * 4)
      return [r * Math.cos(a) - 50, j === 1 ? h : j === 2 ? h * 0.62 : -6, r * Math.sin(a)]
    }
    for (let i = 0; i < 256; i++)
      for (let j = 0; j < 3; j++)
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
  // Cable-stayed sea crossing
  b.move(352, -178)
  b.box(0, 15, 0, 18, 3.75, 978, 0xaebac2)
  for (let side of [-1, 1]) {
    b.box(side * 8.8, 18.75, 0, 0.4, 1.12, 978, cream)
    for (let k = -8; k <= 6; k++) b.box(6 * side, -2, 63 * k, 3.25, 17, 5.8, 0xbfc8ca)
    for (let z of [0, 247]) {
      b.beam([side * 11, 0, z], [side * 3.75, 100, z], 3.15, white, 4, 1.97)
      b.box(0, 89, z, 10, 3, 3, cream)
      for (let s of [-1, 1])
        for (let j = 1; j <= 11; j++)
          b.beam(
            [side * (4 + 0.17 * j), 99 - j * 2, z],
            [side * 8.7, 18, z + s * (j * 9.65 + 9)],
            0.22,
            white,
            4
          )
    }
  }
  b.move(201, 0)
  for (let i of [-1, 1]) {
    b.box(0, 0.17, 39 * i, 43, 0.95, 0.16, iron)
    b.box(-21, 0.17, 25.5 * i, 0.13, 0.95, 27, iron)
    bench(b, -9, 23 * i, 0.18)
    for (let k of [-1, 1]) tree(b, 16 * k, 22 * i, 6, 0.6, 0.17)
  }
  b.box(21, 0.17, 0, 0.15, 0.96, 78, iron)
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
  for (let i = 0; i < 50; i++) {
    let x = 202 + rand(i, 78) * 114,
      z = -106 + rand(67, i) * 92
    b.move(x, z)
    b.box(0, -1.45, 0, 2.6, 0.99, 6, white)
    b.box(0, -0.46, 0, 1.9, 0.69, 2.6, slate)
    b.box(0, 0, 0, 0.1, 7, 0.1, grey)
    if (i % 4 === 1) b.quad([0, 0.45, -0.16], [0, 0.45, -3.1], [0, 6.93, -0.16], [0, 6.93, -0.16], cream)
  }
  for (let k = 0; k < 4; k++) {
    b.move(207 + 30 * k, -55)
    b.box(0, -1.5, 0, 3, 1.15, 109, 0x97795c)
  }
  let wheel = new Batch()
  for (let i = 0; i < 36; i++) {
    let a = (2 * pi * i) / 36,
      da = pi / 18,
      p = (s, k, r) => [s * 2.3, Math.cos(k) * r, Math.sin(k) * r]
    for (let j of [-1, 1]) {
      wheel.beam(p(j, a, 0), p(j, a, 31), 0.092, cream, 3)
      for (let r of [29, 31]) wheel.beam(p(j, a, r), p(j, a + da, r), 0.29, j === 1 ? 0xe9543e : white, 4)
      wheel.beam(p(j, a, 29), p(j, a + da, 31), 0.14, white, 3)
    }
    wheel.beam(p(-2.018, a, 31), p(1, a, 31), 0.12, iron, 6)
  }
  return { env: b.cityMesh(mat), wheel: wheel.mesh(mat) }
}
function pedestrian() {
  let b = new Batch()
  b.beam([0, 0.77, 0], [0, 1.39, 0], 0.184, white, 7, 0.238)
  for (let q of [-1, 1]) {
    b.beam([q * 0.11, 0.06, q * 0.13], [q * 0.1, 0.88, 0], 0.096, 0x434865, 5, 0.12)
    b.beam([q * 0.2, 1.32, 0], [q * 0.28, 0.8, -q * 0.15], 0.071, white)
  }
  b.box(0, 1.4, 0, 0.26, 0.29, 0.24, 0xe4b198)
  b.box(0, 1.63, -0.024, 0.3, 0.12, 0.28, 0x362f29)
  return b
}
export function fleet(batch, n, colors, paint) {
  const geo = batch.geo(),
    t = geo.attributes.tint,
    C = []
  for (let i = 0; i < t.count; i++) {
    let c = new T.Color(t.getX(i), t.getY(i), t.getZ(i)).convertSRGBToLinear()
    c.multiplyScalar(0.74 + geo.attributes.normal.getY(i) * 0.21 + 0.13 * geo.attributes.normal.getX(i))
    C.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  let m = new T.InstancedMesh(
    geo,
    paint || new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    n
  )
  for (let i = 0; i < n; i++) m.setColorAt(i, new T.Color(colors[i % colors.length]))
  m.frustumCulled = false
  m.count = 0
  return m
}
export function life(root, U) {
  const paint = bodyPaint(U.fleet.value, U)
  const colors = [0xffffff, 0xa1bbc2, 0x436998, 0xe28274, 0xf4f1e1, 0x45566c, 0xfdfdfd, 0xe0bc5e]
  const palette = colors.map((c) => new T.Color(c))
  const cars = fleet(exterior('auto'), 60, colors, paint),
    smallCars = fleet(exterior('auto', true), 60, colors, paint),
    trains = fleet(exterior('rail'), 120, [white], paint),
    smallTrains = fleet(exterior('rail', true), 120, [white], paint),
    bus = fleet(exterior('bus'), 6, [white], paint),
    people = fleet(pedestrian(), 100, [0xfffdfd, 0xfdb68e, 0x8095bc, 0xd57476, 0x6db9ba, 0xa89888])
  const groups = [cars, smallCars, trains, smallTrains, bus, people]
  root.add(...groups)
  let paths = [],
    trainsOnLine,
    nBus
  const dummy = new T.Object3D()
  let camera, forward, lite, ride, carLimit, trainLimit
  function put(m, x, y, z, angle, scale = 1, serial = 0) {
    if (forward) {
      const X = x - camera.x,
        Z = z - camera.z,
        d2 = X * X + Z * Z
      if (d2 > (m === people ? (lite ? 96 : 160) ** 2 : m === trains ? 420 ** 2 : (lite ? 200 : 345) ** 2))
        return
      if (
        !(ride && d2 < 90 * 90) &&
        X * forward.x + Z * forward.z + (y - camera.y) * forward.y < -10 - 0.2 * Math.sqrt(d2)
      )
        return
    }
    if (m === cars || m === trains) {
      const d = (x - camera.x) ** 2 + (z - camera.z) ** 2 + (y - camera.y) ** 2
      if (m === cars) {
        if (d > carLimit) m = smallCars
        m.setColorAt(m.count, palette[serial % palette.length])
      } else if (d > trainLimit) m = smallTrains
    }
    dummy.position.set(x, y, z)
    dummy.rotation.y = angle
    dummy.scale.setScalar(scale)
    dummy.updateMatrix()
    m.setMatrixAt(m.count++, dummy.matrix)
  }
  function setup(c, s) {
    trainsOnLine = corridors(s.tracks, L)
    paths = []
    nBus = Math.min(6, Math.ceil(s.byBus / 50))
    // Allocate the visible fleet to actual origin/destination paths, weighted by travelers.
    const routes = s.routes
    let carsWanted = Math.min(56, Math.ceil((s.trips - s.byBus - s.riders) / 7))
    const allocate = (n, mode) => {
      let options = routes.filter((r) => r[mode] > 0),
        total = options.reduce((sum, r) => sum + r[mode], 0)
      if (!options.length) return
      for (let j = 0; j < n; j++) {
        let q = ((j + 0.5) / n) * total
        let { path } = options.find((r) => (q -= r[mode]) <= 0) || options[0]
        let traffic = path.reduce((sum, r) => sum + s.info[key(r.x, r.z)].cong, 0) / path.length
        paths.push({ path, traffic })
      }
    }
    allocate(nBus, 'bus')
    nBus = paths.length
    allocate(carsWanted, 'traffic')
  }
  function update(time, s, hiddenTrack, driver, eye, dir, lightweight, eco) {
    camera = eye
    forward = dir
    lite = lightweight
    ride = driver
    carLimit = (eco ? 67 : lite ? 98 : 158) ** 2
    trainLimit = (eco ? 85 : lite ? 133 : 220) ** 2
    for (let m of groups) m.count = 0
    for (let [i, { path, traffic }] of paths.entries()) {
      let max = path.length - 1
      function walk(t, m, foot = false) {
        let f = t % (2 * max),
          v = f < max ? 1 : -1,
          a = v > 0 ? Math.floor(f) : Math.ceil(max * 2 - f)
        let A = path[a],
          B = path[a + v],
          dx = B.x - A.x,
          dz = B.z - A.z
        let p = f % 1,
          h = foot ? 6.86 + (i % 3) * 0.75 : 2.32
        let turn = Math.atan2(dx, dz),
          x = (A.x + dx * p) * L + dz * h,
          z = (A.z + dz * p) * L - dx * h
        let F = path[a + v * 2]
        if (F && p > 0.69) {
          let nx = F.x - B.x,
            nz = F.z - B.z,
            blend = (p - 0.69) / 0.31
          x += (nz - dz) * h * blend
          z -= (nx - dx) * h * blend
          turn += Math.atan2(nx * dz - nz * dx, nz * dz + nx * dx) * blend
        }
        if (driver && Math.hypot(x - driver.x, z - driver.z) < (m === bus ? 7.55 : 4.88)) return
        put(
          m,
          x,
          0.065 + (foot ? 0.035 * Math.sin(t * 108) : 0),
          z,
          turn,
          foot ? 0.94 + (i % 5) * 0.028 : 1,
          i
        )
      }
      if (eco && i >= nBus && i % 2) continue
      walk(time * (0.32 - 0.18 * traffic) + i * 3.8462, i < nBus ? bus : cars)
      if ((lite && !forward && camera.y > 235) || (eco && !forward)) continue
      walk(time * 0.052 + i * 1.874, people, true)
      if (i < 30) walk(time * 0.058 + i * 3.65 + 1, people, true)
    }
    const { lines, owner } = trainsOnLine
    const riding = owner[hiddenTrack]
    for (let i = 0; i < Math.min(60, lines.length); i++) {
      // One exterior represents the two-car set carrying the player, so hide
      // the whole line, including at a stop where the active segment changes.
      if (riding === i) continue
      const line = lines[i],
        { x, z, dx, dz } = line
      const pos = trainOffset(line, time + 12 + ((i * 31.37) % line.seconds))
      for (let j of [-6.14, 6.14])
        put(
          trains,
          x + dx * (pos + j),
          dx ? 7.1 : 14.1,
          z + dz * (pos + j),
          (dx ? pi / 2 : 0) + (j < 0 ? pi : 0)
        )
    }
    for (let m of groups) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
      if (m.visible && (m === cars || m === smallCars)) m.instanceColor.needsUpdate = true
    }
  }
  return { setup, update }
}
function hall(b, obs) {
  const oak = 0xc09773,
    porcelain = 0xfdf4e3,
    gold = 0xd4a85b,
    brass = 0x967752
  function wall(x, z, w, d, col = porcelain, k = 0, h = 4.36) {
    b.box(x, 0.08, z, w, h, d, col, k, Math.max(1, w / 3), 1)
    obs(x, z, w, d, h)
  }
  function pot(x, z) {
    b.beam([x, 0.08, z], [x, 0.69, z], 0.27, cream, 12, 0.38)
    tree(b, x, z, 1.98, 0.37, 0.68)
  }
  function seat(x, z) {
    b.box(x, 0.12, z, 2.8, 0.49, 0.9, 0x396363)
    b.box(x, 0.54, z + 0.37, 2.8, 0.56, 0.21, 0x244850)
    for (let q of [-1, 1]) b.box(x + q * 1.34, 0.1, z, 0.22, 0.7, 0.88, 0x2f5558)
    obs(x, z, 2.8, 0.9, 1)
  }
  b.floor(0, 0.082, 0, 19, 18, porcelain, 7, 3.4)
  wall(9.4, 0, 0.31, 18)
  wall(-9.4, 0, 0.31, 18)
  // Lobby front, open entry, slatted oak vestibule and glassless garden windows.
  for (let q of [-1, 1]) {
    wall(5.72 * q, 8.9, 7.47, 0.22)
    b.wall(5.72 * q, 0.1, 9.02, 7.42, 4.2, 0, white, 17 - 6, 1, 0.27)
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
  for (let i = 0; i < 18; i++) b.box(4.35 + i * 0.28, 0.1, -0.4, 0.081, 4.12, 0.18, 0x8b694b)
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
  seat(5.6, 6.7)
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
  b.box(0.55, 0.93, -5.12, 1.34, 0.018, 0.73, 0x283e43)
  b.box(1.65, 0.93, -5.13, 0.66, 0.04, 0.49, cream)
  b.box(1.5, 0.98, -5.25, 0.26, 0.014, 0.036, brass)
  b.box(-0.71, 0.92, -5.35, 0.43, 0.08, 0.32, iron)
  b.box(-0.71, 1, -5.35, 0.052, 0.38, 0.04, brass)
  b.box(-0.71, 1.26, -5.23, 0.93, 0.52, 0.075, coal)
  b.box(0.54, 0.11, -6.68, 0.79, 0.53, 0.83, 0x362f2a)
  b.box(0.54, 0.5, -7.04, 0.86, 1.02, 0.19, 0x3d312b)
  for (let q of [-1, 1]) b.box(0.54 + q * 0.43, 0.42, -6.71, 0.09, 0.37, 0.57, 0x9e7646)
  b.floor(0.5, 0.919, -5.09, 4, 1.48, 0xca9968, 6, 1.65)
  b.box(0.5, 0.126, -4.399, 3.7, 0.042, 0.042, gold)
  for (let i = 0; i < 46; i++) b.box(-1.315 + i * 0.081, 0.18, -4.399, 0.024, 0.574, 0.026, 0x885536)
  b.box(0.14, 0.94, -5.44, 0.72, 0.046, 0.28, coal)
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++)
      b.box(-0.168 + i * 0.055, 0.988, -5.536 + 0.063 * j, 0.049, 0.015, 0.054, slate)
  b.box(0.73, 0.949, -5.36, 0.12, 0.062, 0.19, grey)
  b.beam([1.96, 0.91, -4.73], [1.96, 0.988, -4.73], 0.19, brass, 12)
  b.beam([1.96, 1, -4.73], [1.96, 1.55, -4.73], 0.022, brass)
  b.beam([1.96, 1.55, -4.73], [1.65, 1.55, -4.73], 0.023, gold)
  b.beam([1.62, 1.37, -4.73], [1.62, 1.62, -4.73], 0.2, 0x145046, 12, 0.061)
  b.beam([1.62, 1.354, -4.73], [1.62, 1.38, -4.73], 0.19, 0xffe29a, 12)
  for (let j = 0; j < 8; j++)
    b.box(1.65, 0.976, -5.15 + j * 0.021, 0.38 - 0.02 * (j % 3), 0.002, 0.005, slate)
  for (let j = 0; j < 4; j++)
    b.box(-1.13, 0.94 + j * 0.047, -4.78, 0.32, 0.044, 0.46, [0x263e42, 0xccaa76, 0x456e66, 0x934840][j])
  for (let i = 0; i < 8; i++) b.box(0.54, 0.58 + i * 0.1, -6.93, 0.72, 0.022, 0.03, 0x251f1d)
  for (let i of [-1, 1]) {
    b.box(i * 9.18, 0.1, 0, 0.1, 0.22, 17.9, 0x956242)
    b.box(i * 9.18, 3.92, 0, 0.12, 0.19, 17.9, 0x935742)
  }
  for (let i = 0; i < 18; i++) b.box(-8.6 + i * 1.01, 4.03, -4.65, 0.071, 0.12, 8.1, 0xb38a66)
  for (let i = 0; i < 12; i++) b.box(-3.96 + i * 0.72, 1.69, -0.775, 0.07, 2.4, 0.075, 0x986b49)
  b.box(-1.1, 2.5, -0.86, 3.35, 1.12, 0.12, iron)
  b.wall(-1.1, 1.96, -0.93, 3.19, 1.02, pi, white, 40)
  pot(8.16, -7.48)
  pot(-8.2, -7.6)
  seat(2.4, -1.68)
  wall(8.81, -4, 0.67, 5.5, 0x8e6749, 6, 3.52)
  for (let i = 0; i < 5; i++) {
    b.box(8.36, 0.35 + i * 0.64, -4, 0.36, 0.065, 5.5, 0xbb8e62)
    for (let j = 0; j < 23; j++)
      b.box(
        8.35,
        0.42 + i * 0.64,
        -6.44 + j * 0.22,
        0.22,
        0.31 + rand(i, j) * 0.19,
        0.18,
        [iron, 0xa48960, 0x933630, 0x304c43, cream][(j * i + j) % 5]
      )
  }
  for (let x of [-6, 0, 6]) for (let z of [-6, -3, 1, 4, 7]) b.box(x, 4.12, z, 3.46, 0.066, 0.23, 0xffedc2, 5)
  for (let x of [-7.25, 7.25])
    for (let i = 0; i < 3; i++) {
      b.beam([x + i * 0.46, 4.26, 2.2], [x + i * 0.46, 2.75 + 0.37 * (i % 2), 2.2], 0.018, coal)
      b.beam(
        [x + i * 0.46, 2.6 + 0.37 * (i % 2), 2.2],
        [x + i * 0.46, 2.91 + 0.37 * (i % 2), 2.2],
        0.26,
        gold,
        10,
        0.08
      )
    }
}
