// A proposal never mutates the live city. Plans span at most the island's
// bounding box. The preview operates on compact numeric road connectivity,
// leaving population, commuter routing and rendering alone until approval.
import { at, gate, key, land, xmin, xmax, zmin, zmax, types, zoned, volume } from './sim.js'
export const plannable = (t) => t === 'road' || zoned(t)
const stride = xmax - xmin + 3
const cells = (zmax - zmin + 3) * stride
const id = (x, z) => (z - zmin + 1) * stride + x - xmin + 1
const neighbors = [-stride, -1, 1, stride]
function workspace(city) {
  const map = new Uint8Array(cells)
  const pending = new Uint16Array(cells)
  for (const b of Object.values(city.map)) if (b.t === 'road') map[id(b.x, b.z)] = 1
  const start = city.map[gate]
  const source = id(start.x, start.z)
  function reach(lots) {
    const links = map.slice()
    for (const a of lots) if (a.t === 'road') links[a.id] = 1
    let size = 1
    pending[0] = source
    links[source] = 2
    for (let i = 0; i < size; i++) {
      const k = pending[i]
      for (let j = 0; j < 4; j++) {
        const n = k + neighbors[j]
        if (links[n] === 1) {
          links[n] = 2
          pending[size++] = n
        }
      }
    }
    return links
  }
  return reach
}
function evaluate(reach, lots, t, pattern, skipped = 0, obstacles = []) {
  const links = reach(lots)
  let isolated = 0,
    roads = 0,
    served = 0,
    edge = 0,
    expense = 0,
    cost = 0
  for (const a of lots) {
    const road = a.t === 'road'
    if (road) roads++
    const p = a.id
    let status = links[p]
    if (!road) {
      status = Math.max(links[p - stride], links[p - 1], links[p + 1], links[p + stride])
      if (status === 2) served++
      if (status > 0) edge++
    }
    a.ok = status === 2
    if (!a.ok) isolated++
    cost += types[a.t][1]
    expense += types[a.t][2]
  }
  const zones = lots.length - roads
  const seats = zones ? zones * volume[t][1] : 0
  return {
    lots,
    pattern,
    cost,
    expense,
    materials: zones * 2,
    roads,
    zones,
    isolated,
    served,
    edge,
    skipped,
    seats,
    obstacles
  }
}
// Pick one of the two right-angle paths. Existing roads (including stations
// and the regional gateway) are free to cross. Obstacles stop the entire plan.
function avenue(city, a, b, axis, reach) {
  let { x, z } = a
  const lots = [],
    obstacles = []
  let skipped = 0
  for (;;) {
    const old = at(city, x, z)
    if (!land(x, z) || (old && old.t !== 'road')) obstacles.push({ x, z })
    else if (!old) lots.push({ x, z, id: id(x, z), t: 'road' })
    else skipped++
    if (x === b.x && z === b.z) break
    if (x !== b.x && (axis === 'x' || z === b.z)) x += Math.sign(b.x - x)
    else z += Math.sign(b.z - z)
  }
  return evaluate(reach, lots, 'road', axis, skipped, obstacles)
}
function betterLayout(next, best) {
  if (Boolean(next.served) !== Boolean(best.served)) return next.served > 0
  if (next.served && next.isolated !== best.isolated) return next.isolated < best.isolated
  if (next.served !== best.served) return next.served > best.served
  if (next.edge !== best.edge) return next.edge > best.edge
  if (Boolean(next.zones) !== Boolean(best.zones)) return next.zones > 0
  return next.zones > best.zones
}
function blocks(city, t, a, b, mode, reach) {
  const left = Math.min(a.x, b.x),
    top = Math.min(a.z, b.z)
  const w = Math.abs(b.x - a.x) + 1,
    h = Math.abs(b.z - a.z) + 1
  const empty = []
  for (let z = top; z < top + h; z++)
    for (let x = left; x < left + w; x++)
      if (land(x, z) && !at(city, x, z)) empty.push({ x, z, id: id(x, z), u: x - left, v: z - top })
  const skip = w * h - empty.length
  let best
  const tryGrid = (pattern, band, spine) => {
    const isRow = pattern === 'x'
    const lots = empty.map(({ x, z, id, u, v }) => {
      const road = pattern !== 'none' && ((isRow ? v : u) % 3 === band || (isRow ? u : v) === spine)
      return { x, z, id, t: road ? 'road' : t }
    })
    const next = evaluate(reach, lots, t, pattern, skip)
    // Prefer homes and workplaces with an actual connection. In an isolated
    // block, leave room to connect the largest share of lots in a later step.
    if (!best || betterLayout(next, best)) best = next
  }
  if (mode === 'none' || mode === 'auto') tryGrid('none')
  if (mode === 'none' || best?.served === empty.length) return best
  for (const axis of ['x', 'z']) {
    if (mode !== 'auto' && mode !== axis) continue
    const width = axis === 'x' ? w : h,
      depth = axis === 'x' ? h : w
    if (mode === 'auto' && (width === 1 || depth === 1)) continue
    for (let k = 0; k < Math.min(3, depth); k++) {
      tryGrid(axis, k, -1)
      if (width > 1 && depth > 2) {
        tryGrid(axis, k, 0)
        tryGrid(axis, k, width - 1)
      }
    }
  }
  return best
}
export function survey(city, t, start, end, mode = 'auto') {
  if (
    !plannable(t) ||
    ![start, end].every((p) => p && Number.isInteger(p.x) && Number.isInteger(p.z) && land(p.x, p.z))
  )
    return null
  const a = { x: start.x, z: start.z },
    b = { x: end.x, z: end.z }
  const reach = workspace(city)
  let first
  if (t === 'road') {
    if (mode !== 'x' && mode !== 'z') mode = 'auto'
    const x = avenue(city, a, b, 'x', reach),
      z = avenue(city, a, b, 'z', reach)
    const score = (p) => p.obstacles.length * 100000 + p.cost
    first =
      mode === 'x'
        ? x
        : mode === 'z'
          ? z
          : score(x) < score(z)
            ? x
            : score(z) < score(x)
              ? z
              : Math.abs(a.x - b.x) >= Math.abs(a.z - b.z)
                ? x
                : z
  } else {
    if (!['auto', 'x', 'z', 'none'].includes(mode)) mode = 'auto'
    first = blocks(city, t, a, b, mode, reach)
  }
  const { lots, obstacles, cost, zones } = first
  const balance = city.money - cost
  const valid = !!lots.length && !obstacles.length && balance >= 0 && (t === 'road' || zones > 0)
  return { ...first, t, a, b, mode, balance, valid, w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.z - b.z) + 1 }
}
export function applySurvey(city, draft) {
  if (!draft?.valid) return false
  const { t, a, b, mode } = draft
  const updated = survey(city, t, a, b, mode)
  if (!updated?.valid || updated.balance !== draft.balance || updated.lots.length !== draft.lots.length)
    return false
  for (const [i, l] of updated.lots.entries()) {
    const shown = draft.lots[i]
    if (l.id !== shown.id || l.t !== shown.t || l.ok !== shown.ok) return false
  }
  city.money = updated.balance
  for (const { x, z, t } of updated.lots) city.map[key(x, z)] = { x, z, t, l: zoned(t) ? 0 : 1, max: 1, n: 0 }
  return true
}
