// Animation samples commute paths. The monthly simulation alone owns tax,
// ridership and congestion. No drawing quality setting changes traffic flow.
import { L, near, key } from './sim.js'
import { approaches, signalPhase, stopLine } from './roads.js'
const lane = 2.32
// If a street grid surrounds the destination, come home by a parallel
// block. A cul-de-sac instead uses a small, continuous turning circle.
export function returnLoop(city, path) {
  const origin = path[0],
    end = path.at(-1)
  const seen = new Map([[end, null]])
  const list = [end]
  for (let j = 0; j < list.length && j < 192; j++) {
    const a = list[j]
    for (const b of near(city, a.x, a.z)) {
      if (b.t !== 'road' || seen.has(b)) continue
      if ((a === end && b === path.at(-2)) || (b === origin && a === path[1])) continue
      if (b === origin) {
        const back = []
        for (let k = a; k !== end; k = seen.get(k)) back.push(k)
        return path.concat(back.reverse())
      }
      seen.set(b, a)
      list.push(b)
    }
  }
  return path.concat(path.slice(1, -1).reverse())
}
export function lanePath(city, path) {
  const route = returnLoop(city, path)
  return route.map((a, i) => {
    const b = route.at(i - 1),
      c = route[(i + 1) % route.length]
    const dx = a.x - b.x,
      dz = a.z - b.z,
      nx = c.x - a.x,
      nz = c.z - a.z
    const sign = dx * nz - dz * nx
    const back = nx === -dx && nz === -dz
    return {
      x: a.x,
      z: a.z,
      dx,
      dz,
      nx,
      nz,
      sign,
      back,
      signal: approaches(city, a).filter(Boolean).length >= 3
    }
  })
}
// Coordinates advance in metres along the road centreline. Quarter circles
// have a common centre for the two lanes and different inner/outer radii.
export function lanePoint(nodes, distance, h = lane, out = {}) {
  const index = Math.round(distance / L),
    delta = distance - index * L
  const { x, z, dx, dz, nx, nz, sign, back } = nodes[index % nodes.length]
  const span = back ? Math.min(11.98, h * Math.PI * 0.5) : h > 5 ? 10 : 8.1
  let u, v, fx, fz
  if (Math.abs(delta) >= span || (!sign && !back)) {
    fx = delta > 0 ? nx : dx
    fz = delta > 0 ? nz : dz
    u = fx * delta + fz * h
    v = fz * delta - fx * h
  } else if (back) {
    const t = ((1 + delta / span) * Math.PI) / 2,
      c = Math.cos(t),
      s = Math.sin(t)
    u = dx * (h * s - span) + dz * h * c
    v = dz * (h * s - span) - dx * h * c
    fx = dx * c - dz * s
    fz = dz * c + dx * s
  } else {
    const t = ((1 + delta / span) * Math.PI) / 4,
      c = Math.cos(t),
      s = Math.sin(t),
      r = span + sign * h
    u = (nx - dx) * span + r * (s * dx - c * nx)
    v = (nz - dz) * span + r * (s * dz - c * nz)
    fx = dx * c + nx * s
    fz = dz * c + nz * s
  }
  out.x = x * L + u
  out.z = z * L + v
  out.fx = fx
  out.fz = fz
  out.yaw = Math.atan2(fx, fz)
  return out
}
export function signalGap(v, clock) {
  const i = Math.ceil(v.distance / L)
  const target = v.nodes[i % v.nodes.length]
  if (!target.signal) return Infinity
  const gap = i * L - v.distance - stopLine - v.half - 0.55
  if (gap < -0.001) return Infinity
  const phase = signalPhase(target.x, target.z, !!target.dx, clock)
  // A vehicle too close to brake safely at amber clears the intersection.
  return phase === 2 || (phase === 1 && gap >= (v.speed * v.speed) / 10) ? Math.max(gap, 0) : Infinity
}
function followGap(v, other) {
  const dx = other.x - v.x,
    dz = other.z - v.z
  if (Math.abs(dx) > 23 || Math.abs(dz) > 23) return Infinity
  const along = dx * v.fx + dz * v.fz
  if (along <= 0 || along > 23) return Infinity
  const dot = other.fx * v.fx + other.fz * v.fz
  if (dot < 0.42 || Math.abs(dx * v.fz - dz * v.fx) > 1.95) return Infinity
  return Math.max(0, along - v.half - other.half - 1.22)
}
export function driveFleet(list, clock, dt, driver) {
  if (dt <= 0) return
  for (const v of list) {
    let gap = signalGap(v, clock)
    for (const other of list) {
      if (v === other) continue
      gap = Math.min(gap, followGap(v, other))
    }
    if (driver) {
      const x = driver.x - v.x,
        z = driver.z - v.z
      if (Math.abs(x * v.fz - z * v.fx) < 2.17) {
        const along = x * v.fx + z * v.fz
        if (along > 0) gap = Math.min(gap, Math.max(0, along - 3.7 - v.half))
      }
    }
    const i = Math.round(v.distance / L),
      turn = v.nodes[i % v.nodes.length]
    const speed = turn.back && Math.abs(i * L - v.distance) < 7 ? 3.1 : turn.sign > 0 ? 6.35 : v.cruise
    const prior = v.speed
    v.speed = Math.min(v.cruise, speed, v.speed + dt * 2.8, Math.sqrt(gap * 7.4), gap / dt)
    v.brake = v.speed < 0.1 || v.speed < prior - dt * 0.6
    v.turn = ((v.turn || 0) + (dt * v.speed) / (v.bus ? 0.499 : 0.337)) % (Math.PI * 2)
    v.distance = (v.distance + dt * v.speed) % (v.nodes.length * L)
  }
  for (const v of list) lanePoint(v.nodes, v.distance, lane, v)
}
export function assignFleet(city, stats, existing = []) {
  const list = [],
    old = new Map(),
    use = new Map()
  for (const v of existing) old.set(v.id, v)
  const allocate = (n, mode) => {
    const routes = stats.routes.filter((r) => r[mode] > 0)
    const total = routes.reduce((sum, r) => sum + r[mode], 0)
    if (!routes.length) return
    for (let j = 0; j < n; j++) {
      let q = ((j + 0.5) / n) * total
      const { path } = routes.find((r) => (q -= r[mode]) <= 0) || routes[0]
      const nodes = lanePath(city, path)
      const signature = mode + nodes.map((a) => key(a.x, a.z)).join('/')
      const k = use.get(signature) || 0
      use.set(signature, k + 1)
      const id = signature + ':' + k
      const traffic = path.reduce((sum, r) => sum + stats.info[key(r.x, r.z)].cong, 0) / path.length
      const bus = mode === 'bus'
      const cruise = (bus ? 6.8 : 7.7) - 4.25 * traffic
      const v = old.get(id) || { id, speed: cruise, bus, half: bus ? 4.78 : 2.27 }
      v.nodes = nodes
      v.cruise = cruise
      const length = nodes.length * L
      let distance = v.distance ?? length * ((j * 0.61803399 + (bus ? 0.387 : 0.723)) % 1)
      for (let tries = 0; tries < 24; tries++) {
        lanePoint(nodes, distance, lane, v)
        if (!list.some((o) => (o.x - v.x) ** 2 + (o.z - v.z) ** 2 < (o.half + v.half + 1.55) ** 2)) {
          v.distance = distance
          list.push(v)
          break
        }
        distance = (distance + 14.7) % length
      }
    }
  }
  allocate(Math.min(6, Math.ceil(stats.byBus / 50)), 'bus')
  allocate(Math.min(56, Math.ceil((stats.trips - stats.byBus - stats.riders) / 7)), 'traffic')
  return list
}
