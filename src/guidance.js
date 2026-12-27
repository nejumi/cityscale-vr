import { approaches } from './roads.js'
import { lanePoint, signalGap, followGap } from './traffic.js'
import { L, at, key, dirs, types } from './sim.js'
import { tr } from './i18n.js'
const cell = (v) => key(Math.round(v.x / L), Math.round(v.z / L))
const span = 8.1
const footway = 2.32
const timeStep = 1 / 60
const normalize = (a) => Math.atan2(Math.sin(a), Math.cos(a))
function chain(c, start) {
  const from = new Map([[start, null]]),
    order = [start]
  for (let i = 0; i < order.length; i++) {
    const p = order[i]
    for (const [dx, dz] of dirs) {
      const q = at(c, p.x + dx, p.z + dz)
      if (q?.t === 'road' && !from.has(q)) {
        from.set(q, p)
        order.push(q)
      }
    }
  }
  return { order, from }
}
export function routeTitle(info) {
  return (
    (info.category === 'pier'
      ? tr('南ふ頭')
      : info.category === 'waterfront'
        ? tr('海辺')
        : info.category === 'end'
          ? tr('いちばん遠い道')
          : types[info.category][0]) +
    '　' +
    (info.x + 40) +
    '−' +
    (info.z + 26)
  )
}
// One breadth-first search gives a route to each accessible curb. Even a
// new empty town has an outbound or return road for practice.
export function drives(c, v) {
  if (v?.kind !== 'car') return []
  const start = c.map[cell(v)]
  if (start?.t !== 'road') return []
  const { order, from } = chain(c, start)
  const best = new Map(),
    offers = []
  const add = (category, lot, stop) => {
    if (!stop || !from.has(stop) || start === stop) return
    const roads = []
    for (let b = stop; b; b = from.get(b)) roads.push(b)
    if (roads.length < 2) return
    const path = roads.reverse()
    const candidate = { category, x: lot.x, z: lot.z, path }
    offers.push(candidate)
  }
  // Choose the nearest road to the pier even if the original harbor
  // station or the roads leading to it have been removed.
  let bay = null,
    min = Infinity
  for (const b of order) {
    const d = (b.x - 7) ** 2 + b.z * b.z
    if (d < min) {
      min = d
      bay = b
    }
  }
  if (min <= 16) add('waterfront', bay, bay)
  if (c.freight) add('pier', c.map['6,8'], c.map['6,8'])
  for (const b of order) {
    if (b === start) continue
    for (const [dx, dz] of dirs) {
      const lot = at(c, b.x + dx, b.z + dz)
      if (!lot || best.has(lot.t)) continue
      if (['park', 'school', 'hospital', 'hall', 'c', 'i', 'power', 'water'].includes(lot.t))
        best.set(lot.t, [lot, b])
    }
    if (b.station && !best.has('rail')) best.set('rail', [b, b])
  }
  for (const kind of ['hall', 'park', 'rail', 'school', 'hospital', 'c', 'i', 'power', 'water']) {
    if (best.has(kind)) add(kind, ...best.get(kind))
  }
  add('end', order.at(-1), order.at(-1))
  return offers
}
export function guidedRoute(c, origin, lot) {
  const start = c.map[cell(origin)]
  if (start?.t !== 'road' || !lot) return
  const { order, from } = chain(c, start)
  const target = order.find(
    (b) => Math.abs(b.x - lot.x) + Math.abs(b.z - lot.z) === (lot.t === 'road' ? 0 : 1)
  )
  if (!target || target === start) return
  const path = []
  for (let b = target; b; b = from.get(b)) path.push(b)
  return { category: lot.station ? 'rail' : lot.t, x: lot.x, z: lot.z, path: path.reverse() }
}
export function endDistance(c, path) {
  const signal = approaches(c, path.at(-1)).filter(Boolean).length >= 3
  return (path.length - 1) * L - (signal ? 11.58 : 0.5)
}
export function assist(c, v, offer) {
  if (!offer || offer.path.length < 2 || !v || v.kind !== 'car') return false
  const { path, ...goal } = offer
  const nodes = []
  for (const [i, r] of path.entries()) {
    const b = path[i - 1],
      a = path[i + 1]
    if (at(c, r.x, r.z) !== r || r.t !== 'road' || (b && Math.abs(b.x - r.x) + Math.abs(b.z - r.z) !== 1))
      return false
    const dx = b ? r.x - b.x : a.x - r.x,
      dz = b ? r.z - b.z : a.z - r.z
    const nx = a ? a.x - r.x : dx,
      nz = a ? a.z - r.z : dz
    nodes.push({
      x: r.x,
      z: r.z,
      dx,
      dz,
      nx,
      nz,
      back: false,
      sign: dx * nz - dz * nx,
      signal: i !== 0 && approaches(c, r).filter(Boolean).length >= 3
    })
  }
  // Look up the next bend in constant time, even on a long straight.
  let next = 0
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (nodes[i].sign) next = i
    nodes[i].nextBend = next
  }
  const end = endDistance(c, path)
  Object.assign(v, {
    guide: { goal, end },
    nodes,
    distance: 0,
    half: 2.27,
    stop: false,
    waiting: false,
    steer: 0,
    speed: 0,
    arrived: false,
    blocked: false
  })
  setPose(v, true)
  return true
}
function setPose(v, first = false) {
  const p = lanePoint(v.nodes, v.distance, footway)
  v.x = p.x
  v.z = p.z
  v.fx = p.fx
  v.fz = p.fz
  const angle = Math.atan2(-p.fx, -p.fz)
  v.yaw = first ? angle : v.yaw + normalize(angle - v.yaw)
}
export function release(v) {
  if (!v?.guide) return
  delete v.guide
  delete v.nodes
  v.arrived = v.waiting = false
}
export function nextTurn(v) {
  if (!v.guide) return
  const i = Math.max(1, Math.ceil((v.distance - span) / L))
  const j = v.nodes[i]?.nextBend
  if (j) return { turn: v.nodes[j].sign, metres: Math.max(0, Math.ceil(j * L - v.distance - span)) }
  return { turn: 0, metres: Math.max(0, Math.ceil(v.guide.end - v.distance)) }
}
// Point the wheels along the left lane. The player controls the throttle.
// Slow down ahead of corners to limit automatic yaw in a headset.
export function assistStep(v, dt, input, clock, fleet = []) {
  if (v.arrived || dt <= 0) return
  for (let remaining = dt; remaining > 1e-8; remaining -= timeStep) {
    const step = Math.min(remaining, timeStep)
    const turn = nextTurn(v)
    const corner = turn.turn ? Math.sqrt(3.1 ** 2 + 5.2 * turn.metres) : 10.8
    let gap = signalGap(v, clock - remaining + step)
    const stop = v.guide.end - v.distance
    for (const car of fleet) gap = Math.min(gap, followGap(v, car))
    v.waiting = gap < 0.1 && gap < stop
    gap = gap < 1e-6 ? 0 : Math.min(gap, stop)
    const target = Math.min(10.8, corner, Math.sqrt(Math.max(0, 6.4 * gap)), gap / step)
    const gas = input.gas || 0
    const throttle = input.brake || input.reverse || v.stop ? -9.3 : gas > 0 ? 2.7 * gas : -3.9
    v.speed = Math.min(target, Math.max(0, v.speed + step * throttle))
    const turnInput = turn.metres <= 2 && turn.turn ? turn.turn * 0.48 : 0
    v.steer += (turnInput - v.steer) * (1 - Math.exp(-step * 5))
    v.distance += v.speed * step
    if (v.distance >= v.guide.end - 0.002) {
      v.distance = v.guide.end
      v.arrived = true
      v.waiting = false
      v.speed = v.steer = 0
    }
    setPose(v)
    if (v.arrived) break
  }
}
export function guidanceLabel(v, xr) {
  const direction = nextTurn(v)
  const action = v.arrived
    ? tr('到着！')
    : v.waiting
      ? tr('信号・前の車を待っています')
      : (direction.turn > 0 ? tr('右折 ') : direction.turn < 0 ? tr('左折 ') : '↑ ') + direction.metres + ' m'
  return (
    routeTitle(v.guide.goal) +
    '　' +
    action +
    '　' +
    (v.arrived ? '' : xr ? tr('右トリガーで進む　') : tr('W で進む　')) +
    (xr ? 'A' : 'F') +
    tr(' で降車')
  )
}

// Put passengers on paving, facing their destination. The same 5 m road
// half-width is used by the surface mesh. Corners work even on a four-way.
export function sidewalkExit(city, car, valid) {
  const a = city.map[cell(car)]
  if (a?.t !== 'road') return
  const px = a.x * L,
    pz = a.z * L
  const ends = approaches(city, a)
  const goal = car.arrived && car.guide?.goal
  const look = goal && !['waterfront', 'end', 'road'].includes(goal.category)
  let best = Infinity,
    out
  for (const u of [-10.68, -7.08, 0, 7.08, 10.68]) {
    for (const w of [-10.68, -7.08, 0, 7.08, 10.68]) {
      if (u === 0 && w === 0) continue
      if ((u === 0 && ends[w > 0 ? 1 : 3]) || (w === 0 && ends[u > 0 ? 0 : 2])) continue
      const x = px + u,
        z = pz + w
      const score =
        (x - car.x) ** 2 +
        (z - car.z) ** 2 +
        (look ? 0.37 * ((x - goal.x * L) ** 2 + (z - goal.z * L) ** 2) : 0)
      if (score >= best || !valid(x, z)) continue
      best = score
      out = { x, z, yaw: look ? Math.atan2(x - goal.x * L, z - goal.z * L) : car.yaw }
    }
  }
  return out
}
