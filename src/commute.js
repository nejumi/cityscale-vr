// Morning traffic on streets. Fractions describe the shares of the peak period,
// not an instantaneous count of the cars visible on screen.
export const roadCost = 240
export const upkeep = 6
export function pressure(flow, arterial) {
  return Math.min(1, Math.max(0, (flow / (arterial ? 1.8 : 1) - 45) / 120))
}
// Seconds for a 24 m block, including time in queues. Free movement on
// an upgraded link sets the lower bound used by the route search.
const clearTime = (b) => (b.arterial ? 3 : 4)
const delay = (b, flow) => 18 * pressure(flow, b.arterial) ** 2
const steps = (b, end) => Math.abs(b.x - end.x) + Math.abs(b.z - end.z)
function insert(heap, item) {
  let i = heap.length
  heap.push(item)
  while (i) {
    let p = (i - 1) >> 1
    if (heap[p].f <= item.f) break
    heap[i] = heap[p]
    i = p
  }
  heap[i] = item
}
function take(heap) {
  const out = heap[0],
    last = heap.pop()
  if (heap.length) {
    let i = 0
    while (i * 2 + 1 < heap.length) {
      let j = i * 2 + 1
      if (j + 1 < heap.length && heap[j + 1].f < heap[j].f) j++
      if (heap[j].f >= last.f) break
      heap[i] = heap[j]
      i = j
    }
    heap[i] = last
  }
  return out
}
// The job and mode have already been chosen. Look for a faster drive to
// that same destination, accounting for this group's own vehicles. Both
// curb blocks are mandatory, so exclude their fixed cost. Keep ties stable.
function alternative(net, get, path, minimum) {
  const start = path[0],
    end = path.at(-1)
  let ceiling = 0
  for (let i = 1; i + 1 < path.length; i++) {
    const b = path[i]
    ceiling += clearTime(b) + delay(b, get(b).flow)
  }
  // Do not divert drivers for a saving of less than a second.
  ceiling -= 1
  if (ceiling <= minimum * (steps(start, end) - 1)) return
  const original = new Set(path)
  const queue = [{ node: start, g: 0, f: 0 }],
    best = new Map([[start, 0]])
  while (queue.length) {
    const here = take(queue)
    if (here.g !== best.get(here.node)) continue
    if (here.node === end) {
      const via = []
      for (let p = here; p; p = p.from) via.push(p.node)
      return via.reverse()
    }
    for (const next of net.get(here.node)) {
      const flow = get(next).flow + (original.has(next) ? 0 : 1)
      const g = here.g + (next === end ? 0 : clearTime(next) + delay(next, flow))
      if (g >= (best.get(next) ?? Infinity)) continue
      const f = g + Math.max(0, steps(next, end) - 1) * minimum
      if (f >= ceiling) continue
      best.set(next, g)
      insert(queue, { node: next, from: here, g, f })
    }
  }
}
// One route can carry many drivers. Move them only up to the point
// where the next driver would no longer save time. Costs on the
// overlapping parts cancel out of the comparison.
function diversionSize(get, path, via, cars) {
  const oldOnly = path.filter((b) => !via.includes(b)),
    newOnly = via.filter((b) => !path.includes(b))
  function duration(blocks, change) {
    let time = 0
    for (const b of blocks) time += clearTime(b) + delay(b, get(b).flow + change)
    return time
  }
  let lo = 1,
    hi = cars
  while (lo < hi) {
    let k = (lo + hi + 1) >> 1
    if (duration(newOnly, k) + 1 < duration(oldOnly, 1 - k)) lo = k
    else hi = k - 1
  }
  return lo
}
export function distribute(net, get, routes) {
  let detours = 0,
    additional = 0,
    minimum = 4
  for (const b of net.keys())
    if (b.arterial) {
      minimum = 3
      break
    }
  // One bounded pass per month keeps repeated forecasts deterministic.
  // Move only drivers, never subtract rail or bus riders from a street.
  for (let i = 0, n = routes.length; i < n; i++) {
    const route = routes[i]
    const { path, traffic } = route
    if (!traffic || path.length < 3) continue
    const via = alternative(net, get, path, minimum)
    if (!via) continue
    const moved = diversionSize(get, path, via, traffic)
    for (const b of path) get(b).flow -= moved
    for (const b of via) get(b).flow += moved
    detours += moved
    additional += (via.length - path.length) * moved
    if (moved === traffic) route.path = via
    else {
      route.traffic -= moved
      routes.push({ path: via, traffic: moved, bus: 0 })
    }
  }
  let seconds = 0,
    peak = 0,
    roadSeconds = 0
  for (const b of net.keys()) {
    const m = get(b)
    m.cong = pressure(m.flow, b.arterial)
    peak = Math.max(peak, m.cong)
    m.delay = delay(b, m.flow) * m.flow
    seconds += m.delay
    roadSeconds += clearTime(b) * m.flow + m.delay
  }
  return {
    detours,
    additional,
    traffic: peak,
    delayMinutes: Math.round(seconds / 60),
    driveMinutes: Math.round(roadSeconds / 60)
  }
}
