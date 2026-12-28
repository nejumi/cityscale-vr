// Unstitch sleeves and trouser cuffs fused in the static scans. Cut only
// cross-limb faces, then close the hidden inside surfaces before re-rigging.
import * as T from 'three'
import { MeshoptSimplifier as S } from 'meshoptimizer'
export function sleeve(x, y, model) {
  const shoulder = model === 1 ? 0.159 : 0.175
  const seam = shoulder + Math.max(0, Math.min(1, (1.169 - y) / 0.32)) * (0.207 - shoulder)
  return Math.abs(x) > seam ? Math.sign(x) : 0
}
export function tailor(g, model) {
  if (model !== 1) return
  const { position: p, uv, normal: n } = g.attributes
  const xyz = Array.from(p.array),
    norm = Array.from(n.array),
    tex = Array.from(uv.array)
  const labels = [],
    idx = g.index.array,
    out = []
  const remap = S.generatePositionRemap(p.array, 3),
    edges = new Map()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    labels.push(y < 0.4 ? Math.sign(x) : sleeve(x, y, model))
  }
  const key = (a, b) => Math.min(a, b) * p.count + Math.max(a, b)
  const cut = (a, b) => {
    let k = key(remap[a], remap[b])
    if (edges.has(k)) edges.delete(k)
    else edges.set(k, [remap[a], remap[b]])
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2]
    const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3
    if (
      ((model === 1 && y < 0.34) || (y > 0.814 && y < 1.201)) &&
      (labels[a] !== labels[b] || labels[b] !== labels[c])
    )
      continue
    out.push(a, b, c)
    cut(a, b)
    cut(b, c)
    cut(c, a)
  }
  // Retract each side towards its own garment, leaving a narrow air gap.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    if (model === 1 && y < 0.342) xyz[i * 3] += Math.sign(x) * 0.008 * Math.min(1, (0.342 - y) * 12)
    if (y > 0.73 && y < 1.32 && labels[i])
      xyz[i * 3] +=
        Math.sign(x) * (model === 1 ? 0.015 : 0.013) * Math.min(1, (1.32 - y) * 9, (y - 0.73) * 13)
  }
  const rings = []
  while (edges.size) {
    const [a, b] = edges.values().next().value
    const ring = [a]
    edges.delete(key(a, b))
    let j = b
    while (j !== a) {
      ring.push(j)
      const next = [...edges.values()].find((e) => e.includes(j))
      if (!next) break
      edges.delete(key(...next))
      j = next[0] === j ? next[1] : next[0]
    }
    if (ring.length > 2) rings.push(ring)
  }
  for (const loop of rings) {
    for (const label of new Set(loop.map((i) => labels[i]))) {
      const ring = loop.filter((i) => labels[i] === label)
      if (ring.length < 3) continue

      const centre = new T.Vector3()
      for (const i of ring) centre.add(new T.Vector3().fromArray(xyz, 3 * i))
      centre.divideScalar(ring.length)
      if (centre.y > 0.34 && centre.y < 0.78) continue
      if (centre.y > 0.78) {
        const side = Math.sign(centre.x)
        for (const i of ring) {
          const y = xyz[3 * i + 1],
            f = T.MathUtils.smoothstep(y, 0.79, 0.879) * (1 - T.MathUtils.smoothstep(y, 1.07, 1.19))
          if (!label && y < 0.9) xyz[i * 3 + 1] = Math.max(y, 0.889)
          xyz[i * 3] = T.MathUtils.lerp(
            xyz[i * 3],
            side * ((model === 1 ? 0.17 : 0.184) + (label ? 0.038 : 0) + (0.99 - y) * 0.083),
            f * 0.87
          )
        }
        centre.x = side * ((model === 1 ? 0.17 : 0.184) + (label ? 0.041 : 0))
      }
      const tip = xyz.length / 3
      const sign =
        centre.y < 0.34
          ? -Math.sign(centre.x)
          : Math.sign(centre.x) * (sleeve(centre.x, centre.y, model) ? -1 : 1)
      const sample = ring.reduce((a, b) =>
        Math.abs(p.getY(b) - centre.y) < Math.abs(p.getY(a) - centre.y) ? b : a
      )
      // Use one local fabric swatch for the inside, independent of UV island boundaries.
      let best = sample,
        err = Infinity
      if (centre.y > 0.5)
        for (let j = 0; j < p.count; j++) {
          const q = (Math.abs(p.getX(j)) - 0.095) ** 2 + (p.getY(j) - 1.12) ** 2 + (p.getZ(j) + 0.132) ** 2
          if (q < err) {
            err = q
            best = j
          }
        }
      const u = uv.getX(best),
        v = uv.getY(best)
      for (const i of ring) {
        xyz.push(...xyz.slice(i * 3, i * 3 + 3))
        norm.push(...norm.slice(i * 3, i * 3 + 3))
        tex.push(u, v)
      }
      const centreIndex = xyz.length / 3
      xyz.push(...centre.toArray())
      norm.push(sign * 0.78, -0.61, 0)
      tex.push(u, v)
      for (let k = 0; k < ring.length; k++) out.push(tip + k, centreIndex, tip + ((k + 1) % ring.length))
    }
  }
  // Copies of the same vertex on opposite sides of a UV seam must
  // move together or they leave small holes on the edge of the sweater.
  for (let i = 0; i < p.count; i++)
    if (remap[i] !== i) {
      for (let j = 0; j < 3; j++) xyz[i * 3 + j] = xyz[remap[i] * 3 + j]
    }
  g.setIndex(out)
  for (const [name, data, d] of [
    ['position', xyz, 3],
    ['normal', norm, 3],
    ['uv', tex, 2]
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, d))
  console.log(
    'Tailored',
    model,
    'rings',
    rings.map((r) => r.length).filter((n) => n > 9)
  )
}
