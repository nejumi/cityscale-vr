// A pedestrian walks along a continuous sidewalk, crossing only at marked
// junctions. A road change truncates or extends the same outing in place.
import { L, at } from './sim.js'
import { signalTime, signalHalf } from './roads.js'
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
        // Avoid dropping a new walker into an active crossing.
        const offset = w.u - Math.round(w.u / L) * L
        if (Math.abs(offset) < 6) w.u -= offset + w.sign * 6
      }
      Object.assign(w, { dx, dz, h, from, to, rate, lateral })
      line.push(w)
    }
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
  w.moving = step > 0
  w.step += step
  w.u += step * sign
  if (w.u >= w.to || w.u <= w.from) {
    w.u = Math.min(w.to, Math.max(w.from, w.u))
    if (step) w.sign = -sign
  }
  w.x = dx * w.u + dz * (lateral * L + h)
  w.z = dz * w.u + dx * (lateral * L + h)
  w.yaw = Math.atan2(dx * w.sign, dz * w.sign)
  if (dt > 0) w.swing = w.moving ? Math.sin(w.step * 4.35) * 0.335 : 0
  return w
}
