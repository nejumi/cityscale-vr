// A pedestrian walks along a continuous sidewalk, crossing only at marked
// junctions. A road change truncates or extends the same outing in place.
import { L, at } from './sim.js'
import { signalTime, signalHalf } from './roads.js'
// Keep opposite flows on different halves of the same pavement. Precompute
// which routes can actually meet when the street layout changes.
const contacts = new WeakMap()
const lane = (sign) => (sign > 0 ? 6.73 : 7.65)
function place(w) {
  const cross = w.lateral * L + w.offset
  w.x = w.dx * w.u + w.dz * cross
  w.z = w.dz * w.u + w.dx * cross
  w.yaw = Math.atan2(w.dx * w.sign, w.dz * w.sign)
}
export function walkways(c, paths, walkers = []) {
  const line = []
  for (let i = 0; i < paths.length; i++) {
    const nodes = paths[i].nodes
    for (let j = 0; j < (i < 30 ? 2 : 1); j++) {
      const node = nodes[(i + j * 3) % nodes.length]
      const dx = Math.abs(node.dx),
        dz = Math.abs(node.dz)
      const side = (i + j) % 2 ? 1 : -1
      const h = side * (6.44 + ((i + 2 * j) % 3) * 0.46)
      const lateral = dx ? node.z : node.x
      const origin = dx ? node.x : node.z
      const road = (u) => at(c, dx * u + dz * lateral, dz * u + dx * lateral)?.t === 'road'
      let min = origin,
        max = origin
      while (min > origin - 6 && road(min - 1)) min--
      while (max < origin + 6 && road(max + 1)) max++
      if (max <= min) continue
      const from = min * L + 10,
        to = max * L - 10
      const rate = 1.44 + ((i * 7 + j * 3) % 9) * 0.032
      const w = walkers[line.length] || {}
      if (w.dx !== dx || w.lateral !== lateral || w.h !== h || w.u < from || w.u > to) {
        w.u = from + (to - from) * ((i * 0.6180339 + j * 0.387 + 0.157) % 1)
        w.sign = (i + 2 * j) % 4 < 2 ? 1 : -1
        w.step = 0
        w.offset = side * lane(w.sign)
        w.blend = 0
        // Avoid dropping a new walker into an active crossing.
        const offset = w.u - Math.round(w.u / L) * L
        if (Math.abs(offset) < 6) w.u -= offset + w.sign * 6
      }
      Object.assign(w, { dx, dz, h, from, to, rate, lateral })
      place(w)
      // Snapping to the same stop line can put several origins at one point.
      const originU = w.u
      let attempt = 0
      while (line.some((p) => (w.x - p.x) ** 2 + (w.z - p.z) ** 2 < 0.91 ** 2) && attempt < 28) {
        attempt++
        const t = originU - w.sign * 4.93 * attempt
        w.u = from + ((((t - from) % (to - from)) + (to - from)) % (to - from))
        const offset = w.u - Math.round(w.u / L) * L
        if (Math.abs(offset) < 6) w.u -= offset + w.sign * 6
        place(w)
      }
      if (attempt === 28 && line.some((p) => (w.x - p.x) ** 2 + (w.z - p.z) ** 2 < 0.91 ** 2)) continue
      line.push(w)
    }
  }
  for (const w of line) {
    const cross = w.lateral * L + Math.sign(w.h) * 7.19
    contacts.set(
      w,
      line.filter((p) => {
        if (w === p) return false
        const other = p.lateral * L + Math.sign(p.h) * 7.19
        if (p.dx === w.dx) return other === cross && p.to >= w.from - 2 && p.from <= w.to + 2
        return other > w.from - 2 && other < w.to + 2 && cross > p.from - 2 && cross < p.to + 2
      })
    )
  }
  return line
}
export function stroll(c, w, time, dt) {
  const { dx, dz, h, lateral, sign } = w
  let step = dt * w.rate
  const next = Math.round(w.u / L)
  const x = dx * next + dz * lateral,
    z = dz * next + dx * lateral
  const gap = (next * L - w.u) * sign - 5.84
  if (gap >= -0.0001 && gap <= step && at(c, x + dz * Math.sign(h), z + dx * Math.sign(h))?.t === 'road') {
    // Wait until there is enough time to reach the other pavement before
    // the crossing road receives green. A person already on the road finishes.
    const seconds = signalTime(x, z, !!dx, time)
    if (seconds + 11.68 / w.rate > signalHalf - 0.2) step = Math.max(0, gap)
  }
  w.offset ??= h
  const change = Math.sign(h) * lane(sign) - w.offset
  let shift = Math.sign(change) * Math.min(Math.abs(change), dt * 1.75)
  if (Math.abs(change) > 0.02 && contacts.has(w)) step = 0
  if (dt > 0) {
    for (const p of contacts.get(w) || []) {
      const ahead = (p.u - w.u) * sign
      if (p.dx === dx) {
        if (
          shift &&
          Math.abs(ahead) < 0.88 &&
          Math.abs(w.offset + shift - p.offset) < 0.8 &&
          Math.abs(w.offset + shift - p.offset) < Math.abs(w.offset - p.offset)
        )
          shift = 0
        if (ahead > 0 && ahead < 2 && Math.abs(w.offset - p.offset) < 0.79)
          step = Math.min(step, Math.max(0, ahead - 0.92))
        continue
      }
      // Yield to the pedestrian reaching the corner first.
      const along = (p.lateral * L + p.offset - w.u) * sign
      const across = (lateral * L + w.offset - p.u) * p.sign
      if (along < 0 || along > 2 || across < -0.81 || across > 1.64) continue
      if (across / p.rate < along / w.rate || (across / p.rate === along / w.rate && dx))
        step = Math.min(step, Math.max(0, along - 0.87))
    }
  }
  w.offset += shift
  if (step < 1e-6) step = 0
  w.moving = step > 0
  w.step += step
  w.u += step * sign
  if (w.u >= w.to || w.u <= w.from) {
    w.u = Math.min(w.to, Math.max(w.from, w.u))
    if (step) w.sign = -sign
  }
  place(w)
  if (dt > 0) w.swing = w.moving ? Math.sin(w.step * 4.35) * 0.335 : 0
  return w
}
