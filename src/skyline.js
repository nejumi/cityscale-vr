// Deterministic architecture. Height, envelopes and upper setbacks belong to
// the lot, so approaching a tower never swaps in a different silhouette.
import { rand } from './sim.js'
const pale = 0xf3f0e7,
  steel = 0x536570,
  graphite = 0x364653,
  silver = 0xc9d4d3,
  white = 0xffffff
const palettes = [
  [0xd1ecff, 0x516a7e],
  [0xfff5e5, 0xd1b99b],
  [0xe6e9ea, 0xf3f0e5],
  [0xfef2de, 0x805944],
  [0xfff8eb, 0xf5e9da],
  [0xe2fbff, 0x486578],
  [0xffffff, 0xf2f6f3],
  [0xf9eee2, 0x914d35]
]
export function silhouette({ x, z, t, l, wing }) {
  const seed = (n) => rand(x, z, n)
  const home = t === 'r',
    civic = t === 'school' || t === 'hospital'
  const landmark = t === 'c' && x === 1 && z === -1 && l === 4
  const levels = landmark
    ? 25
    : t === 'school'
      ? wing
        ? 5
        : 3
      : t === 'hospital'
        ? wing
          ? 7
          : 5
        : Math.floor([0, 1, 4, 9, 17][l] + seed(31) * [0, 3, 4, 8, 14][l])
  const style = seed(26)
  const skin = landmark
    ? 0
    : civic
      ? 1
      : home
        ? style < 0.34
          ? 2
          : style < 0.62
            ? 4
            : 6
        : l < 3
          ? [1, 3, 5, 7][Math.floor(style * 4)]
          : [0, 5, 5, 7, 1, 0][Math.floor(style * 6)]
  const glass = skin === 0 || skin === 5
  const [tone, rim] = palettes[skin]
  const shape = landmark ? 4 : civic || levels < 7 ? 0 : Math.floor(seed(22) * 5)
  const w = civic ? 16.4 : 16 + seed(21) * 3.62,
    d = civic ? 16.4 : 14.9 + seed(32) * 4.4
  const sections = []
  const floor = home ? 3.11 : 3.6
  const height = 4.42 + floor * levels
  let from = 0
  function mass(u, v, width, depth, to, face = skin, corner = 0) {
    if (to <= from) return
    sections.push({
      x: u,
      z: v,
      w: width,
      d: depth,
      base: 4.42 + from * floor,
      top: 4.42 + to * floor,
      levels: to - from,
      skin: face,
      corner
    })
    from = to
  }
  if (civic && wing) {
    mass(0, 0, w, d, levels - 2)
    mass(0, 0, 12.5, 12.5, levels, 5, 0.624)
  } else if (shape === 1) {
    // Retail podium with a slender shaft offset behind a terrace.
    mass(0, 0, w, d, 3, glass ? 1 : skin)
    mass(0, -1, w * 0.81, d * 0.73, levels, skin, glass ? 1.2 : 0)
  } else if (shape === 2) {
    const k = seed(29) < 0.5 ? -1 : 1
    mass(0, 0, w, d, levels - 5)
    mass(k * 1.74, 0, w - 4.2, d - 2.2, levels - 2)
    mass(k * 3.34, -0.3, w - 7.8, d - 3, levels)
  } else if (shape === 3) {
    mass(0, 0, w, d, levels, skin, Math.min(w, d) * 0.225)
  } else if (shape === 4) {
    mass(0, 0, w, d, Math.min(4, levels - 2), landmark ? 5 : skin)
    mass(0, 0, w - 0.85, d - 0.92, levels - 2, skin, landmark ? 2.25 : 0)
    mass(0, 0, w - 3, d - 3.2, levels, glass ? 5 : skin, landmark ? 2 : 0)
  } else mass(0, 0, w, d, levels)
  return {
    levels,
    shape,
    sections,
    w,
    d,
    height,
    skin,
    tone,
    rim,
    glass,
    home,
    landmark,
    civic,
    seed: seed(37),
    variation: seed(38)
  }
}

function ring(m, y, out = 0) {
  const X = m.w / 2 + out,
    Z = m.d / 2 + out,
    k = m.corner
  const x = m.x,
    z = m.z
  if (!k)
    return [
      [x - X, y, z + Z],
      [x + X, y, z + Z],
      [x + X, y, z - Z],
      [x - X, y, z - Z]
    ]
  return [
    [x - X + k, y, z + Z],
    [x + X - k, y, z + Z],
    [x + X, y, z + Z - k],
    [x + X, y, z - Z + k],
    [x + X - k, y, z - Z],
    [x - X + k, y, z - Z],
    [x - X, y, z - Z + k],
    [x - X, y, z + Z - k]
  ]
}
function shell(b, m, bottom, top, color, material = 0, out = 0, v = 1, cap = false) {
  const A = ring(m, bottom, out),
    B = ring(m, top, out)
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length
    const corner = A.length === 8 && i % 2 === 1
    b.quad(
      A[i],
      A[j],
      B[j],
      B[i],
      corner ? 0xdce4e7 : color,
      corner && material ? 15 : material,
      corner ? 0.26 : 1,
      v
    )
  }
  if (cap)
    for (let j = 1; j < B.length - 1; j += 2)
      b.quad(B[0], B[j], B[j + 1], B[j + 2], cap === true ? 0xadb7b8 : cap)
}
export function distantTower(b, profile) {
  for (let [i, m] of profile.sections.entries()) {
    const base = i ? m.base : 0.06
    shell(
      b,
      m,
      base,
      m.top,
      m.skin === profile.skin ? profile.tone : palettes[m.skin][0],
      10 + m.skin,
      0,
      m.levels / 4,
      true
    )
  }
}
function roof(b, m, p) {
  const { x, z, top: y, w, d } = m
  const { seed, variation, levels, landmark, glass } = p
  const rim = glass ? graphite : p.rim
  shell(b, m, y - 0.02, y + 0.61, rim, 0, 0.055)
  if (landmark) {
    const crown = { ...m, w: w - 1.6, d: d - 1.6 }
    shell(b, crown, y, y + 4.3, steel, 0, 0, 1, true)
    shell(b, crown, y + 3.35, y + 3.72, 0x8bd8d1, 5, 0.035)
    for (const [x, , z] of ring(crown, y, 0.11)) b.box(x, y, z, 0.45, 6.3, 0.45, silver)
    b.box(x, y + 4.3, z, 4, 2.8, 4, steel)
  } else {
    const core = 1.25 + seed * 2.9
    const dx = seed > 0.5 ? -0.18 : 0.18
    b.box(x + w * dx, y, z - d * 0.11, w * 0.37, core, d * 0.37, 0xbcc4c5)
    b.box(x + w * dx, y + core, z - d * 0.11, w * 0.4, 0.18, d * 0.4, graphite)
    if (variation < 0.33) {
      // Inset roof garden, terrace and skylight.
      b.floor(x, y + 0.04, z + d * 0.29, w * 0.83, 2.9, 0x6d954e, 3, 6)
      b.floor(x - w * dx, y + 0.044, z - d * 0.11, 2.62, d * 0.39, 0x416e7c)
      for (let i of [-1, 0, 1])
        b.box(x - w * dx + 1.35 * i, y + 0.044, z - d * 0.11, 0.082, 0.062, d * 0.42, silver)
    } else {
      for (let i = -1; i <= 1; i++) {
        b.box(x - w * dx, y, z + i * d * 0.22, 2.03, 0.78, d * 0.19, pale)
        b.floor(x - w * dx, y + 0.799, z + i * d * 0.22, 1.46, d * 0.14, graphite)
      }
    }
  }
  if (landmark || (levels >= 14 && variation > 0.61)) {
    const start = landmark ? y + 7.08 : y + 1.21 + seed * 2.9
    const u = landmark ? x : x + (seed > 0.5 ? -0.18 : 0.18) * w
    const v = landmark ? z : z - d * 0.11
    const rise = landmark ? 9 : 3.5 + 4 * seed
    b.box(u, start, v, 0.185, rise, 0.185, steel)
    b.box(u, start + rise, v, 0.157, 2.7, 0.157, white)
    b.box(u, start + rise + 2.7, v, 0.277, 0.36, 0.277, 0xff553a, 5)
  }
}
export function upperFloors(b, p) {
  const { glass, home, skin, rim, variation, landmark } = p
  for (const m of p.sections) {
    const h = m.top - m.base
    const tint = m.skin === skin ? p.tone : palettes[m.skin][0]
    shell(b, m, m.base, m.top, tint, 10 + m.skin, 0, m.levels / 4, true)
    if (m.corner === 0) {
      if (home) {
        // Balcony fronts and soffits are two quads per side. Avoid filling the
        // hidden inside of each slab with the faces of a solid box.
        for (let level = 0; level < m.levels; level++) {
          const y = m.base + (h * level) / m.levels
          for (let q of [-1, 1]) {
            const z = m.z + q * (m.d * 0.5 + 0.46)
            b.wall(m.x, y, z, m.w + 0.1, 0.151, q === 1 ? 0 : Math.PI, rim)
            b.floor(m.x, y + 0.15, z - q * 0.22, m.w + 0.1, 0.491, rim)
            b.floor(m.x, y + 0.012, z - q * 0.215, m.w + 0.09, 0.49, 0x9099a0)
          }
        }
        if (variation > 0.35)
          for (const q of [-1, 1]) b.box(m.x + q * (m.w * 0.5 + 0.04), m.base, m.z, 0.31, h, 1.81, rim)
      } else if (glass) {
        for (const q of [-1, 1]) {
          b.box(m.x + q * (m.w / 2 + 0.034), m.base, m.z, 0.269, h, 1.42, steel)
          b.box(m.x + q * m.w * 0.313, m.base, m.z + m.d * 0.5 + 0.08, 0.176, h, 0.244, silver)
        }
      }
    }
    if (!home || m.corner) {
      for (let j = 4; j < m.levels; j += variation > 0.52 ? 4 : 6) {
        const y = m.base + (h * j) / m.levels
        shell(b, m, y - 0.081, y + 0.132, rim, 0, 0.064)
      }
    }
    if (m !== p.sections.at(-1))
      shell(b, m, m.top - 0.12, m.top + 0.27, landmark ? 0x82c6c1 : rim, landmark ? 5 : 0, 0.068)
  }
  roof(b, p.sections.at(-1), p)
}
